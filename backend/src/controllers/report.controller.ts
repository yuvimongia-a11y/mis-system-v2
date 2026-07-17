import { Request, Response } from 'express';
import { reportService } from '../services/report.service';
import { exportService } from '../services/export.service';
import { reportDateRangeQuerySchema } from '../dto/report.dto';

function sendExportable(req: Request, res: Response, title: string, data: Record<string, unknown>[]): void {
  const format = (req.query.format as string) || 'json';
  if (format === 'csv') {
    const csv = exportService.toCsv(data);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${title}.csv"`);
    res.send(csv);
    return;
  }
  if (format === 'xlsx') {
    const buffer = exportService.toExcelBuffer(data, title);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${title}.xlsx"`);
    res.send(buffer);
    return;
  }
  if (format === 'pdf') {
    exportService.streamPdfTable(res, title, data);
    return;
  }
  res.json({ success: true, data });
}

export const reportController = {
  async claimsSummary(req: Request, res: Response): Promise<void> {
    const { from, to, departmentId } = reportDateRangeQuerySchema.parse(req.query);
    const data = await reportService.claimsSummary(from, to, departmentId);
    res.json({ success: true, data });
  },

  async approvalTurnaround(req: Request, res: Response): Promise<void> {
    const { from, to } = reportDateRangeQuerySchema.parse(req.query);
    const data = await reportService.approvalTurnaround(from, to);
    res.json({ success: true, data });
  },

  async spendBreakdown(req: Request, res: Response): Promise<void> {
    const { from, to } = reportDateRangeQuerySchema.parse(req.query);
    const data = await reportService.spendBreakdown(from, to);
    sendExportable(req, res, 'spend_breakdown', data.byEmployee);
  },

  async assetUtilization(_req: Request, res: Response): Promise<void> {
    const data = await reportService.assetUtilization();
    res.json({ success: true, data });
  },

  async assetPerEmployee(req: Request, res: Response): Promise<void> {
    const data = await reportService.assetPerEmployee();
    const flattened = data.map((a) => ({
      employee: a.employee.fullName,
      employeeCode: a.employee.employeeCode,
      department: a.employee.department?.name ?? '',
      assetTag: a.asset.assetTag,
      category: a.asset.category,
      makeModel: a.asset.makeModel,
      issueDate: a.issueDate.toISOString().split('T')[0],
    }));
    sendExportable(req, res, 'asset_per_employee', flattened);
  },
};
