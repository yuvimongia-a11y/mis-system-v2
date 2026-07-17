import { Request, Response } from 'express';
import { assetService } from '../services/asset.service';
import { exportService } from '../services/export.service';
import { ApiError } from '../utils/ApiError';
import {
  RegisterAssetDto,
  IssueAssetDto,
  ReturnAssetDto,
  TransferAssetDto,
  MaintenanceDto,
  RetireAssetDto,
  LostDamagedDto,
  assetListQuerySchema,
} from '../dto/asset.dto';

export const assetController = {
  async register(req: Request, res: Response): Promise<void> {
    const asset = await assetService.registerAsset(req.user!.sub, req.body as RegisterAssetDto);
    res.status(201).json({ success: true, data: asset });
  },

  async issue(req: Request, res: Response): Promise<void> {
    const { employeeId, issueCondition } = req.body as IssueAssetDto;
    const assignment = await assetService.issueAsset(req.user!.sub, req.params.id, employeeId, issueCondition);
    res.json({ success: true, data: assignment });
  },

  async returnAsset(req: Request, res: Response): Promise<void> {
    const { returnCondition } = req.body as ReturnAssetDto;
    const asset = await assetService.returnAsset(req.user!.sub, req.params.id, returnCondition);
    res.json({ success: true, data: asset });
  },

  async transfer(req: Request, res: Response): Promise<void> {
    const { toEmployeeId, condition } = req.body as TransferAssetDto;
    const assignment = await assetService.transferAsset(req.user!.sub, req.params.id, toEmployeeId, condition);
    res.json({ success: true, data: assignment });
  },

  async logMaintenance(req: Request, res: Response): Promise<void> {
    const record = await assetService.logMaintenance(req.user!.sub, req.params.id, req.body as MaintenanceDto);
    res.status(201).json({ success: true, data: record });
  },

  async setUnderMaintenance(req: Request, res: Response): Promise<void> {
    const asset = await assetService.setUnderMaintenance(req.user!.sub, req.params.id);
    res.json({ success: true, data: asset });
  },

  async retire(req: Request, res: Response): Promise<void> {
    const { reason } = req.body as RetireAssetDto;
    const asset = await assetService.retireAsset(req.user!.sub, req.params.id, reason);
    res.json({ success: true, data: asset });
  },

  async reportLostDamaged(req: Request, res: Response): Promise<void> {
    const { type, details } = req.body as LostDamagedDto;
    const asset = await assetService.reportLostOrDamaged(req.user!.sub, req.params.id, type, details);
    res.json({ success: true, data: asset });
  },

  async history(req: Request, res: Response): Promise<void> {
    const asset = await assetService.getAssetHistory(req.params.id);
    res.json({ success: true, data: asset });
  },

  async search(req: Request, res: Response): Promise<void> {
    const query = assetListQuerySchema.parse(req.query);
    const assets = await assetService.searchAssets(query);
    res.json({ success: true, data: assets });
  },

  async myAssets(req: Request, res: Response): Promise<void> {
    const assets = await assetService.listAssetsForEmployee(req.user!.sub);
    res.json({ success: true, data: assets });
  },

  // FR-3.11 - handover/return acknowledgment PDF
  async handoverDoc(req: Request, res: Response): Promise<void> {
    const isReturn = req.query.type === 'RETURN';
    const assignment = await assetService.getLatestAssignment(req.params.id, isReturn);
    if (!assignment) throw ApiError.notFound('No assignment record found for this asset');

    exportService.streamHandoverDoc(res, {
      type: isReturn ? 'RETURN' : 'ISSUE',
      assetTag: assignment.asset.assetTag,
      makeModel: assignment.asset.makeModel,
      serialNumber: assignment.asset.serialNumber,
      employeeName: assignment.employee.fullName,
      employeeCode: assignment.employee.employeeCode,
      date: isReturn ? assignment.returnDate ?? new Date() : assignment.issueDate,
      condition: isReturn ? assignment.returnCondition ?? '' : assignment.issueCondition,
    });
  },
};
