import { Router } from 'express';
import { assetController } from '../controllers/asset.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  registerAssetDtoSchema,
  issueAssetDtoSchema,
  returnAssetDtoSchema,
  transferAssetDtoSchema,
  maintenanceDtoSchema,
  retireAssetDtoSchema,
  lostDamagedDtoSchema,
} from '../dto/asset.dto';

const router = Router();
router.use(authenticate);

const adminOnly = authorize('ADMIN');

/**
 * @openapi
 * /api/assets:
 *   post:
 *     tags: [Assets]
 *     summary: Register a new asset (Admin/IT only)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 *   get:
 *     tags: [Assets]
 *     summary: Search/filter/paginate assets
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 */
router.post('/', adminOnly, validateBody(registerAssetDtoSchema), assetController.register);
router.get('/', assetController.search);
router.get('/mine', assetController.myAssets);

router.get('/:id/history', assetController.history);
router.get('/:id/handover-document', assetController.handoverDoc);

router.post('/:id/issue', adminOnly, validateBody(issueAssetDtoSchema), assetController.issue);
router.post('/:id/return', adminOnly, validateBody(returnAssetDtoSchema), assetController.returnAsset);
router.post('/:id/transfer', adminOnly, validateBody(transferAssetDtoSchema), assetController.transfer);
router.post('/:id/maintenance', adminOnly, validateBody(maintenanceDtoSchema), assetController.logMaintenance);
router.post('/:id/under-maintenance', adminOnly, assetController.setUnderMaintenance);
router.post('/:id/retire', adminOnly, validateBody(retireAssetDtoSchema), assetController.retire);
router.post('/:id/lost-damaged', adminOnly, validateBody(lostDamagedDtoSchema), assetController.reportLostDamaged);

export default router;
