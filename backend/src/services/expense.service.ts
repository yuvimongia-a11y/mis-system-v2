import { ApprovalLevel, ClaimStatus } from '@prisma/client';
import { ApiError } from '../utils/ApiError';
import { generateClaimNumber } from '../utils/generators';
import { parsePagination, toSkipTake, buildPaginatedResult } from '../utils/pagination';
import { notificationService } from './notification.service';
import { auditService } from './audit.service';
import {
  expenseClaimRepository,
  expenseLineItemRepository,
  attachmentRepository,
  approvalActionRepository,
} from '../repositories/expenseClaim.repository';
import { expenseCategoryRepository, slaConfigRepository } from '../repositories/expenseCategory.repository';
import { userRepository } from '../repositories/user.repository';
import {
  CreateClaimDto,
  EditClaimDto,
  ClaimListQuery,
  OrgWideClaimListQuery,
} from '../dto/expense.dto';

type ApprovalDecision = 'APPROVE' | 'REJECT' | 'RETURN_FOR_CORRECTION';

export const expenseService = {
  // FR-1.1 / FR-1.3 / FR-1.4 - create claim (draft or submit directly)
  async createClaim(employeeId: string, data: CreateClaimDto) {
    const employee = await userRepository.findById(employeeId);
    if (!employee) throw ApiError.notFound('Employee not found');

    let exceedsPolicy = false;
    let totalAmount = 0;

    for (const li of data.lineItems) {
      const category = await expenseCategoryRepository.findById(li.categoryId);
      if (!category || !category.isActive) {
        throw ApiError.badRequest(`Invalid or inactive expense category: ${li.categoryId}`);
      }
      totalAmount += li.amount;
      if (category.policyLimit !== null && li.amount > Number(category.policyLimit)) {
        exceedsPolicy = true;
      }
    }

    const claim = await expenseClaimRepository.create({
      claimNumber: generateClaimNumber(),
      employee: { connect: { id: employeeId } },
      costCenter: data.costCenter,
      projectCode: data.projectCode,
      totalAmount,
      exceedsPolicy,
      status: 'DRAFT',
      lineItems: {
        create: data.lineItems.map((li) => ({
          category: { connect: { id: li.categoryId } },
          amount: li.amount,
          dateIncurred: new Date(li.dateIncurred),
          description: li.description,
        })),
      },
    });

    await auditService.log({
      userId: employeeId,
      action: 'CLAIM_CREATED',
      entityType: 'ExpenseClaim',
      entityId: claim.id,
    });

    if (data.submit) {
      return this.submitClaim(claim.id, employeeId);
    }
    return claim;
  },

  // FR-1.5 - mandatory field/attachment validation before submission
  async validateForSubmission(claimId: string) {
    const claim = await expenseClaimRepository.findRawById(claimId);
    if (!claim) throw ApiError.notFound('Claim not found');

    const lineItems = await expenseLineItemRepository.findByClaimIdWithAttachments(claimId);
    for (const li of lineItems) {
      if (!li.description || li.description.trim().length === 0) {
        throw ApiError.badRequest('All line items must have a description');
      }
      if (li.attachments.length === 0) {
        throw ApiError.badRequest(`Line item "${li.description}" is missing a required receipt attachment`);
      }
    }
    return claim;
  },

  // FR-1.4 -> FR-2.1: submit moves DRAFT/RETURNED -> PENDING_L1, routes to employee's L1 approver
  async submitClaim(claimId: string, employeeId: string) {
    const claim = await this.validateForSubmission(claimId);
    if (claim.employeeId !== employeeId) throw ApiError.forbidden('Not your claim');
    if (claim.status !== 'DRAFT' && claim.status !== 'RETURNED_FOR_CORRECTION') {
      throw ApiError.badRequest(`Cannot submit a claim with status ${claim.status}`);
    }

    const employee = await userRepository.findById(employeeId);
    if (!employee?.l1ApproverId) {
      throw ApiError.badRequest('No L1 approver configured for this employee');
    }

    const isResubmission = claim.status === 'RETURNED_FOR_CORRECTION';
    const previousStatus: ClaimStatus = claim.status;

    const updated = await expenseClaimRepository.update(claimId, {
      status: 'PENDING_L1',
      l1Approver: { connect: { id: employee.l1ApproverId } },
      ...(employee.l2ApproverId ? { l2Approver: { connect: { id: employee.l2ApproverId } } } : {}),
      submittedAt: new Date(),
    });

    await approvalActionRepository.create({
      claim: { connect: { id: claimId } },
      actor: { connect: { id: employeeId } },
      actionType: isResubmission ? 'RESUBMIT' : 'SUBMIT',
      statusBefore: previousStatus,
      statusAfter: 'PENDING_L1',
    });

    await notificationService.notify({
      userId: employee.l1ApproverId,
      title: 'New expense claim pending your approval',
      message: `Claim ${updated.claimNumber} from ${employee.fullName} is awaiting your L1 approval.`,
      relatedEntityType: 'ExpenseClaim',
      relatedEntityId: claimId,
    });
    await notificationService.notify({
      userId: employeeId,
      title: 'Claim submitted',
      message: `Your claim ${updated.claimNumber} has been submitted and is pending L1 approval.`,
      relatedEntityType: 'ExpenseClaim',
      relatedEntityId: claimId,
    });

    return updated;
  },

  // FR-1.10 - withdraw before L1 review completes
  async withdrawClaim(claimId: string, employeeId: string) {
    const claim = await expenseClaimRepository.findRawById(claimId);
    if (!claim) throw ApiError.notFound('Claim not found');
    if (claim.employeeId !== employeeId) throw ApiError.forbidden('Not your claim');
    if (claim.status !== 'SUBMITTED' && claim.status !== 'PENDING_L1') {
      throw ApiError.badRequest('Claim can only be withdrawn before L1 approval is complete');
    }

    const updated = await expenseClaimRepository.update(claimId, { status: 'WITHDRAWN' });

    await approvalActionRepository.create({
      claim: { connect: { id: claimId } },
      actor: { connect: { id: employeeId } },
      actionType: 'WITHDRAW',
      statusBefore: claim.status,
      statusAfter: 'WITHDRAWN',
    });

    return updated;
  },

  // FR-1.9 - edit a returned (or draft) claim
  async editClaim(claimId: string, employeeId: string, data: EditClaimDto) {
    const claim = await expenseClaimRepository.findRawById(claimId);
    if (!claim) throw ApiError.notFound('Claim not found');
    if (claim.employeeId !== employeeId) throw ApiError.forbidden('Not your claim');
    if (claim.status !== 'DRAFT' && claim.status !== 'RETURNED_FOR_CORRECTION') {
      throw ApiError.badRequest('Only draft or returned claims can be edited');
    }

    let totalAmount: number = Number(claim.totalAmount);

    if (data.lineItems) {
      await expenseLineItemRepository.deleteAllForClaim(claimId);
      totalAmount = data.lineItems.reduce((sum, li) => sum + li.amount, 0);
      await expenseLineItemRepository.createMany(
        claimId,
        data.lineItems.map((li) => ({
          categoryId: li.categoryId,
          amount: li.amount,
          dateIncurred: new Date(li.dateIncurred),
          description: li.description,
        }))
      );
    }

    return expenseClaimRepository.update(claimId, {
      costCenter: data.costCenter ?? claim.costCenter,
      projectCode: data.projectCode ?? claim.projectCode,
      totalAmount,
    });
  },

  // FR-2.3 / BR-1 / BR-2 / BR-3 - core approval action handler for both L1 and L2
  async actOnClaim(
    claimId: string,
    actorId: string,
    level: ApprovalLevel,
    action: ApprovalDecision,
    comments?: string
  ) {
    const claim = await expenseClaimRepository.findRawById(claimId);
    if (!claim) throw ApiError.notFound('Claim not found');

    // BR-3: no self-approval
    if (claim.employeeId === actorId) {
      throw ApiError.forbidden('An approver cannot approve their own submitted claim');
    }

    if (level === 'L1') {
      if (claim.status !== 'PENDING_L1') {
        throw ApiError.badRequest(`Claim is not pending L1 approval (current: ${claim.status})`);
      }
      if (claim.l1ApproverId !== actorId) {
        throw ApiError.forbidden('You are not the designated L1 approver for this claim');
      }
    } else {
      if (claim.status !== 'PENDING_L2') {
        throw ApiError.badRequest(`Claim is not pending L2 approval (current: ${claim.status})`);
      }
      if (claim.l2ApproverId !== actorId) {
        throw ApiError.forbidden('You are not the designated L2 approver for this claim');
      }
    }

    if (action !== 'APPROVE' && !comments) {
      throw ApiError.badRequest('Comments are mandatory for rejection or return for correction');
    }

    let newStatus: ClaimStatus;
    let notifyTitle = '';
    let notifyMessage = '';

    if (action === 'APPROVE' && level === 'L1') {
      // FR-2.2: auto-route to L2
      newStatus = 'PENDING_L2';
      notifyTitle = 'Claim approved at L1 — pending L2';
      notifyMessage = `Claim ${claim.claimNumber} has been approved at L1 and routed for L2 approval.`;
    } else if (action === 'APPROVE' && level === 'L2') {
      newStatus = 'APPROVED';
      notifyTitle = 'Claim fully approved';
      notifyMessage = `Your claim ${claim.claimNumber} has been fully approved and is pending reimbursement.`;
    } else if (action === 'REJECT') {
      newStatus = 'REJECTED';
      notifyTitle = 'Claim rejected';
      notifyMessage = `Your claim ${claim.claimNumber} was rejected at ${level}. Reason: ${comments ?? ''}`;
    } else {
      // BR-2: return for correction stops the workflow, returns to employee
      newStatus = 'RETURNED_FOR_CORRECTION';
      notifyTitle = 'Claim returned for correction';
      notifyMessage = `Your claim ${claim.claimNumber} was returned for correction at ${level}. Reason: ${comments ?? ''}`;
    }

    const updated = await expenseClaimRepository.update(claimId, {
      status: newStatus,
      ...(level === 'L1' ? { l1ActedAt: new Date() } : { l2ActedAt: new Date() }),
    });

    await approvalActionRepository.create({
      claim: { connect: { id: claimId } },
      actor: { connect: { id: actorId } },
      level,
      actionType: action,
      comments,
      statusBefore: claim.status,
      statusAfter: newStatus,
    });

    if (newStatus === 'PENDING_L2' && claim.l2ApproverId) {
      await notificationService.notify({
        userId: claim.l2ApproverId,
        title: 'New expense claim pending your approval',
        message: `Claim ${claim.claimNumber} has been approved by L1 and is awaiting your L2 approval.`,
        relatedEntityType: 'ExpenseClaim',
        relatedEntityId: claimId,
      });
    }

    // FR-1.7: notify employee of every status change
    await notificationService.notify({
      userId: claim.employeeId,
      title: notifyTitle,
      message: notifyMessage,
      relatedEntityType: 'ExpenseClaim',
      relatedEntityId: claimId,
    });

    return updated;
  },

  // FR-2.9 - reassign a pending claim to an alternate approver
  async reassignApprover(claimId: string, adminId: string, level: ApprovalLevel, newApproverId: string) {
    const claim = await expenseClaimRepository.findRawById(claimId);
    if (!claim) throw ApiError.notFound('Claim not found');

    const updated = await expenseClaimRepository.update(
      claimId,
      level === 'L1'
        ? { l1Approver: { connect: { id: newApproverId } } }
        : { l2Approver: { connect: { id: newApproverId } } }
    );

    await approvalActionRepository.create({
      claim: { connect: { id: claimId } },
      actor: { connect: { id: adminId } },
      level,
      actionType: 'REASSIGN',
      comments: `Reassigned ${level} approver to ${newApproverId}`,
      statusBefore: claim.status,
      statusAfter: claim.status,
    });

    await notificationService.notify({
      userId: newApproverId,
      title: 'Claim reassigned to you',
      message: `Claim ${claim.claimNumber} has been reassigned to you for ${level} approval.`,
      relatedEntityType: 'ExpenseClaim',
      relatedEntityId: claimId,
    });

    return updated;
  },

  // FR-2.10 - Finance marks L2-approved claim reimbursed
  async markReimbursed(claimId: string, financeUserId: string, paymentRef?: string) {
    const claim = await expenseClaimRepository.findRawById(claimId);
    if (!claim) throw ApiError.notFound('Claim not found');
    if (claim.status !== 'APPROVED') {
      throw ApiError.badRequest('Only fully approved claims can be marked as reimbursed');
    }

    const updated = await expenseClaimRepository.update(claimId, {
      status: 'REIMBURSED',
      reimbursedAt: new Date(),
      paymentRef,
    });

    await approvalActionRepository.create({
      claim: { connect: { id: claimId } },
      actor: { connect: { id: financeUserId } },
      actionType: 'MARK_REIMBURSED',
      comments: paymentRef ? `Payment ref: ${paymentRef}` : undefined,
      statusBefore: 'APPROVED',
      statusAfter: 'REIMBURSED',
    });

    await notificationService.notify({
      userId: claim.employeeId,
      title: 'Claim reimbursed',
      message: `Your claim ${claim.claimNumber} has been marked as reimbursed.${
        paymentRef ? ` Payment ref: ${paymentRef}` : ''
      }`,
      relatedEntityType: 'ExpenseClaim',
      relatedEntityId: claimId,
    });

    return updated;
  },

  // FR-2.8 - SLA escalation job (invoked by cron)
  async runSlaEscalationCheck(): Promise<{ escalatedCount: number }> {
    const slaConfigs = await slaConfigRepository.findAll();
    const now = new Date();
    let escalatedCount = 0;

    for (const config of slaConfigs) {
      const status: ClaimStatus = config.level === 'L1' ? 'PENDING_L1' : 'PENDING_L2';
      const allPending = await expenseClaimRepository.findManyOrgWide({ status }, 0, 1000);

      for (const claim of allPending.items) {
        if (!claim.submittedAt) continue;
        const daysSince = Math.floor((now.getTime() - claim.submittedAt.getTime()) / (1000 * 60 * 60 * 24));
        const currentApproverId = config.level === 'L1' ? claim.l1ApproverId : claim.l2ApproverId;

        if (daysSince >= config.escalationDays && config.escalateToUserId) {
          await expenseClaimRepository.update(
            claim.id,
            config.level === 'L1'
              ? { l1Approver: { connect: { id: config.escalateToUserId } } }
              : { l2Approver: { connect: { id: config.escalateToUserId } } }
          );
          await approvalActionRepository.create({
            claim: { connect: { id: claim.id } },
            actor: { connect: { id: config.escalateToUserId } },
            level: config.level,
            actionType: 'ESCALATE',
            comments: `Auto-escalated after SLA breach (${daysSince} days)`,
            statusBefore: claim.status,
            statusAfter: claim.status,
          });
          await notificationService.notify({
            userId: config.escalateToUserId,
            title: 'Claim escalated to you (SLA breach)',
            message: `Claim ${claim.claimNumber} was escalated to you after exceeding the ${config.level} SLA.`,
            relatedEntityType: 'ExpenseClaim',
            relatedEntityId: claim.id,
          });
          escalatedCount++;
        } else if (daysSince >= config.daysToAct && currentApproverId) {
          await notificationService.notify({
            userId: currentApproverId,
            title: 'SLA breach warning',
            message: `Claim ${claim.claimNumber} has exceeded the configured SLA of ${config.daysToAct} days for ${config.level} action.`,
            relatedEntityType: 'ExpenseClaim',
            relatedEntityId: claim.id,
          });
        }
      }
    }
    return { escalatedCount };
  },

  async getClaimById(claimId: string) {
    const claim = await expenseClaimRepository.findById(claimId);
    if (!claim) throw ApiError.notFound('Claim not found');
    return claim;
  },

  // FR-1.8 - claim history with filters + pagination
  async listClaimsForEmployee(employeeId: string, query: ClaimListQuery) {
    const pagination = parsePagination(query);
    const { skip, take } = toSkipTake(pagination);
    const { items, total } = await expenseClaimRepository.findManyForEmployee(
      {
        employeeId,
        status: query.status,
        from: query.from,
        to: query.to,
        categoryId: query.categoryId,
        search: query.search,
      },
      skip,
      take
    );
    return buildPaginatedResult(items, total, pagination);
  },

  // FR-2.11 - admin/finance org-wide view with filters + pagination
  async listClaimsOrgWide(query: OrgWideClaimListQuery) {
    const pagination = parsePagination(query);
    const { skip, take } = toSkipTake(pagination);
    const { items, total } = await expenseClaimRepository.findManyOrgWide(
      {
        status: query.status,
        approverId: query.approverId,
        departmentId: query.departmentId,
        from: query.from,
        to: query.to,
        minAmount: query.minAmount ? Number(query.minAmount) : undefined,
        maxAmount: query.maxAmount ? Number(query.maxAmount) : undefined,
        search: query.search,
      },
      skip,
      take
    );
    return buildPaginatedResult(items, total, pagination);
  },

  async listPendingForApprover(approverId: string, level: ApprovalLevel, query: ClaimListQuery) {
    const pagination = parsePagination(query);
    const { skip, take } = toSkipTake(pagination);
    const { items, total } = await expenseClaimRepository.findManyPendingForApprover(
      approverId,
      level,
      skip,
      take
    );
    return buildPaginatedResult(items, total, pagination);
  },

  async attachReceiptToLineItem(
    lineItemId: string,
    file: { originalname: string; path: string; mimetype: string; size: number }
  ) {
    const lineItem = await expenseLineItemRepository.findById(lineItemId);
    if (!lineItem) throw ApiError.notFound('Line item not found');

    return attachmentRepository.create({
      lineItem: { connect: { id: lineItemId } },
      fileName: file.originalname,
      storedPath: file.path,
      mimeType: file.mimetype,
      fileSizeBytes: file.size,
    });
  },

  listCategories() {
    return expenseCategoryRepository.findAll();
  },

  createCategory(name: string, description?: string, policyLimit?: number) {
    return expenseCategoryRepository.create({ name, description, policyLimit });
  },

  updateCategory(
    id: string,
    data: { name?: string; description?: string; policyLimit?: number | null; isActive?: boolean }
  ) {
    return expenseCategoryRepository.update(id, data);
  },

  listSlaConfigs() {
    return slaConfigRepository.findAll();
  },

  upsertSlaConfig(level: ApprovalLevel, daysToAct: number, escalationDays: number, escalateToUserId?: string) {
    return slaConfigRepository.upsert(level, daysToAct, escalationDays, escalateToUserId);
  },
};
