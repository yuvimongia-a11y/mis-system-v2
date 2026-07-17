import { Request, Response } from 'express';
import { ApprovalLevel } from '@prisma/client';
import { expenseService } from '../services/expense.service';
import { ApiError } from '../utils/ApiError';
import {
  CreateClaimDto,
  EditClaimDto,
  ApprovalActionDto,
  ReassignDto,
  ReimburseDto,
  CategoryDto,
  UpdateCategoryDto,
  SlaConfigDto,
  claimListQuerySchema,
  orgWideClaimListQuerySchema,
} from '../dto/expense.dto';

export const expenseController = {
  async create(req: Request, res: Response): Promise<void> {
    const claim = await expenseService.createClaim(req.user!.sub, req.body as CreateClaimDto);
    res.status(201).json({ success: true, data: claim });
  },

  async submit(req: Request, res: Response): Promise<void> {
    const claim = await expenseService.submitClaim(req.params.id, req.user!.sub);
    res.json({ success: true, data: claim });
  },

  async edit(req: Request, res: Response): Promise<void> {
    const claim = await expenseService.editClaim(req.params.id, req.user!.sub, req.body as EditClaimDto);
    res.json({ success: true, data: claim });
  },

  async withdraw(req: Request, res: Response): Promise<void> {
    const claim = await expenseService.withdrawClaim(req.params.id, req.user!.sub);
    res.json({ success: true, data: claim });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const claim = await expenseService.getClaimById(req.params.id);
    res.json({ success: true, data: claim });
  },

  async myClaims(req: Request, res: Response): Promise<void> {
    const query = claimListQuerySchema.parse(req.query);
    const claims = await expenseService.listClaimsForEmployee(req.user!.sub, query);
    res.json({ success: true, data: claims });
  },

  async orgWide(req: Request, res: Response): Promise<void> {
    const query = orgWideClaimListQuerySchema.parse(req.query);
    const claims = await expenseService.listClaimsOrgWide(query);
    res.json({ success: true, data: claims });
  },

  async pendingForMe(req: Request, res: Response): Promise<void> {
    const query = claimListQuerySchema.parse(req.query);
    const level: ApprovalLevel = req.query.level === 'L2' ? 'L2' : 'L1';
    const claims = await expenseService.listPendingForApprover(req.user!.sub, level, query);
    res.json({ success: true, data: claims });
  },

  async actL1(req: Request, res: Response): Promise<void> {
    const { action, comments } = req.body as ApprovalActionDto;
    const claim = await expenseService.actOnClaim(req.params.id, req.user!.sub, 'L1', action, comments);
    res.json({ success: true, data: claim });
  },

  async actL2(req: Request, res: Response): Promise<void> {
    const { action, comments } = req.body as ApprovalActionDto;
    const claim = await expenseService.actOnClaim(req.params.id, req.user!.sub, 'L2', action, comments);
    res.json({ success: true, data: claim });
  },

  async reassign(req: Request, res: Response): Promise<void> {
    const { level, newApproverId } = req.body as ReassignDto;
    const claim = await expenseService.reassignApprover(req.params.id, req.user!.sub, level, newApproverId);
    res.json({ success: true, data: claim });
  },

  async markReimbursed(req: Request, res: Response): Promise<void> {
    const { paymentRef } = req.body as ReimburseDto;
    const claim = await expenseService.markReimbursed(req.params.id, req.user!.sub, paymentRef);
    res.json({ success: true, data: claim });
  },

  async uploadAttachment(req: Request, res: Response): Promise<void> {
    const file = req.file;
    if (!file) throw ApiError.badRequest('No file uploaded');
    const attachment = await expenseService.attachReceiptToLineItem(req.params.lineItemId, file);
    res.status(201).json({ success: true, data: attachment });
  },

  async listCategories(_req: Request, res: Response): Promise<void> {
    const categories = await expenseService.listCategories();
    res.json({ success: true, data: categories });
  },

  async createCategory(req: Request, res: Response): Promise<void> {
    const { name, description, policyLimit } = req.body as CategoryDto;
    const category = await expenseService.createCategory(name, description, policyLimit);
    res.status(201).json({ success: true, data: category });
  },

  async updateCategory(req: Request, res: Response): Promise<void> {
    const category = await expenseService.updateCategory(req.params.id, req.body as UpdateCategoryDto);
    res.json({ success: true, data: category });
  },

  async listSlaConfigs(_req: Request, res: Response): Promise<void> {
    const configs = await expenseService.listSlaConfigs();
    res.json({ success: true, data: configs });
  },

  async upsertSlaConfig(req: Request, res: Response): Promise<void> {
    const { level, daysToAct, escalationDays, escalateToUserId } = req.body as SlaConfigDto;
    const config = await expenseService.upsertSlaConfig(level, daysToAct, escalationDays, escalateToUserId);
    res.json({ success: true, data: config });
  },
};
