import { ApiError } from '../utils/ApiError';
import { generateAssetTag } from '../utils/generators';
import { parsePagination, toSkipTake, buildPaginatedResult } from '../utils/pagination';
import { notificationService } from './notification.service';
import {
  assetRepository,
  assetAssignmentRepository,
  maintenanceRecordRepository,
  assetEventRepository,
} from '../repositories/asset.repository';
import { userRepository } from '../repositories/user.repository';
import { RegisterAssetDto, MaintenanceDto, AssetListQuery } from '../dto/asset.dto';

export const assetService = {
  // FR-3.1 - register new asset
  async registerAsset(actorId: string, data: RegisterAssetDto) {
    const asset = await assetRepository.create({
      assetTag: generateAssetTag(data.category),
      category: data.category,
      makeModel: data.makeModel,
      serialNumber: data.serialNumber,
      purchaseDate: new Date(data.purchaseDate),
      purchaseCost: data.purchaseCost,
      warrantyExpiry: data.warrantyExpiry ? new Date(data.warrantyExpiry) : undefined,
      condition: data.condition || 'New',
      status: 'IN_STOCK',
    });

    await assetEventRepository.create({
      asset: { connect: { id: asset.id } },
      eventType: 'REGISTERED',
      actor: { connect: { id: actorId } },
      details: `Asset registered: ${asset.assetTag}`,
    });

    return asset;
  },

  // FR-3.2 - issue asset to employee (BR-5: only one active holder at a time)
  async issueAsset(actorId: string, assetId: string, employeeId: string, issueCondition: string) {
    const asset = await assetRepository.findById(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');
    if (asset.status !== 'IN_STOCK') {
      throw ApiError.badRequest(
        `Asset is currently ${asset.status} and must be available before it can be issued (BR-5/BR-6)`
      );
    }

    const employee = await userRepository.findById(employeeId);
    if (!employee) throw ApiError.notFound('Employee not found');

    const assignment = await assetAssignmentRepository.create({
      asset: { connect: { id: assetId } },
      employee: { connect: { id: employeeId } },
      issueCondition,
      isActive: true,
    });
    await assetRepository.update(assetId, { status: 'ISSUED', condition: issueCondition });
    await assetEventRepository.create({
      asset: { connect: { id: assetId } },
      eventType: 'ISSUED',
      actor: { connect: { id: actorId } },
      details: `Issued to employee ${employee.fullName} (${employee.employeeCode})`,
    });

    await notificationService.notify({
      userId: employeeId,
      title: 'Asset issued to you',
      message: `Asset ${asset.assetTag} (${asset.makeModel}) has been issued to you.`,
      relatedEntityType: 'Asset',
      relatedEntityId: assetId,
    });

    return assignment;
  },

  // FR-3.6 - return asset from employee
  async returnAsset(actorId: string, assetId: string, returnCondition: string) {
    const asset = await assetRepository.findById(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');
    if (asset.status !== 'ISSUED') {
      throw ApiError.badRequest('Only currently issued assets can be returned');
    }

    const activeAssignment = await assetAssignmentRepository.findActiveByAssetId(assetId);
    if (!activeAssignment) throw ApiError.notFound('No active assignment found for this asset');

    await assetAssignmentRepository.update(activeAssignment.id, {
      returnDate: new Date(),
      returnCondition,
      isActive: false,
    });
    await assetRepository.update(assetId, { status: 'IN_STOCK', condition: returnCondition });
    await assetEventRepository.create({
      asset: { connect: { id: assetId } },
      eventType: 'RETURNED',
      actor: { connect: { id: actorId } },
      details: `Returned with condition: ${returnCondition}`,
    });

    return assetRepository.findById(assetId);
  },

  // FR-3.7 - direct transfer between employees
  async transferAsset(actorId: string, assetId: string, toEmployeeId: string, condition: string) {
    const asset = await assetRepository.findById(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');
    if (asset.status !== 'ISSUED') {
      throw ApiError.badRequest('Only currently issued assets can be transferred');
    }

    const activeAssignment = await assetAssignmentRepository.findActiveByAssetId(assetId);
    if (!activeAssignment) throw ApiError.notFound('No active assignment found for this asset');

    const toEmployee = await userRepository.findById(toEmployeeId);
    if (!toEmployee) throw ApiError.notFound('Target employee not found');

    await assetAssignmentRepository.update(activeAssignment.id, {
      returnDate: new Date(),
      returnCondition: condition,
      isActive: false,
    });
    await assetEventRepository.create({
      asset: { connect: { id: assetId } },
      eventType: 'TRANSFERRED',
      actor: { connect: { id: actorId } },
      details: `Transferred from previous holder to ${toEmployee.fullName}`,
    });
    const newAssignment = await assetAssignmentRepository.create({
      asset: { connect: { id: assetId } },
      employee: { connect: { id: toEmployeeId } },
      issueCondition: condition,
      isActive: true,
    });
    await assetRepository.update(assetId, { condition });

    await notificationService.notify({
      userId: toEmployeeId,
      title: 'Asset transferred to you',
      message: `Asset ${asset.assetTag} (${asset.makeModel}) has been transferred to you.`,
      relatedEntityType: 'Asset',
      relatedEntityId: assetId,
    });

    return newAssignment;
  },

  // FR-3.5 - log maintenance event
  async logMaintenance(actorId: string, assetId: string, data: MaintenanceDto) {
    const asset = await assetRepository.findById(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');

    const record = await maintenanceRecordRepository.create({
      asset: { connect: { id: assetId } },
      description: data.description,
      cost: data.cost,
      vendor: data.vendor,
      date: data.date ? new Date(data.date) : new Date(),
    });

    await assetEventRepository.create({
      asset: { connect: { id: assetId } },
      eventType: 'MAINTENANCE_LOGGED',
      actor: { connect: { id: actorId } },
      details: data.description,
    });

    return record;
  },

  async setUnderMaintenance(_actorId: string, assetId: string) {
    const asset = await assetRepository.findById(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');
    return assetRepository.update(assetId, { status: 'UNDER_MAINTENANCE' });
  },

  // FR-3.8 - retire/dispose
  async retireAsset(actorId: string, assetId: string, reason: string) {
    const asset = await assetRepository.findById(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');
    if (asset.status === 'ISSUED') {
      throw ApiError.badRequest('Asset must be returned before it can be retired');
    }

    await assetRepository.update(assetId, { status: 'RETIRED' });
    await assetEventRepository.create({
      asset: { connect: { id: assetId } },
      eventType: 'RETIRED',
      actor: { connect: { id: actorId } },
      details: `Retired. Reason: ${reason}`,
    });

    return assetRepository.findById(assetId);
  },

  async reportLostOrDamaged(actorId: string, assetId: string, type: 'LOST' | 'DAMAGED', details: string) {
    const asset = await assetRepository.findById(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');

    await assetRepository.update(assetId, { status: type === 'LOST' ? 'LOST' : 'DAMAGED' });
    await assetEventRepository.create({
      asset: { connect: { id: assetId } },
      eventType: type === 'LOST' ? 'LOST_REPORTED' : 'DAMAGED_REPORTED',
      actor: { connect: { id: actorId } },
      details,
    });

    return assetRepository.findById(assetId);
  },

  // FR-3.9 - full history
  async getAssetHistory(assetId: string) {
    const asset = await assetRepository.findByIdWithHistory(assetId);
    if (!asset) throw ApiError.notFound('Asset not found');
    return asset;
  },

  // FR-3.10 - search & filter with pagination
  async searchAssets(query: AssetListQuery) {
    const pagination = parsePagination(query);
    const { skip, take } = toSkipTake(pagination);
    const { items, total } = await assetRepository.findMany(
      {
        category: query.category,
        status: query.status,
        employeeId: query.employeeId,
        search: query.search,
      },
      skip,
      take
    );
    return buildPaginatedResult(items, total, pagination);
  },

  // FR-3.4 - employee's own assets
  listAssetsForEmployee(employeeId: string) {
    return assetAssignmentRepository.findManyActiveForEmployee(employeeId);
  },

  listAllActiveAssignments() {
    return assetAssignmentRepository.findManyActive();
  },

  getLatestAssignment(assetId: string, isReturn: boolean) {
    return assetAssignmentRepository.findLatestForAsset(assetId, !isReturn);
  },
};
