import { Router } from 'express';
import { reportController } from '../controllers/report.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN', 'FINANCE', 'L2_APPROVER'));

/**
 * @openapi
 * /api/reports/claims-summary:
 *   get:
 *     tags: [Reports]
 *     summary: Claims summary dashboard data
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 */
router.get('/claims-summary', reportController.claimsSummary);
router.get('/approval-turnaround', reportController.approvalTurnaround);
router.get('/spend-breakdown', reportController.spendBreakdown);
router.get('/asset-utilization', reportController.assetUtilization);
router.get('/asset-per-employee', reportController.assetPerEmployee);

export default router;
