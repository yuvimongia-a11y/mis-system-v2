import { Router } from 'express';
import { expenseController } from '../controllers/expense.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { uploadReceipt } from '../middleware/upload.middleware';
import {
  createClaimDtoSchema,
  editClaimDtoSchema,
  approvalActionDtoSchema,
  reassignDtoSchema,
  reimburseDtoSchema,
  categoryDtoSchema,
  updateCategoryDtoSchema,
  slaConfigDtoSchema,
} from '../dto/expense.dto';

const router = Router();
router.use(authenticate);

/**
 * @openapi
 * /api/expenses:
 *   post:
 *     tags: [Expenses]
 *     summary: Create a new expense claim (draft or submitted)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 */
router.post('/', validateBody(createClaimDtoSchema), expenseController.create);
router.get('/mine', expenseController.myClaims);
router.get('/org-wide', authorize('ADMIN', 'FINANCE'), expenseController.orgWide);
router.get('/pending-approval', authorize('L1_APPROVER', 'L2_APPROVER'), expenseController.pendingForMe);

router.get('/categories', expenseController.listCategories);
router.post('/categories', authorize('ADMIN'), validateBody(categoryDtoSchema), expenseController.createCategory);
router.patch('/categories/:id', authorize('ADMIN'), validateBody(updateCategoryDtoSchema), expenseController.updateCategory);

router.get('/sla-configs', authorize('ADMIN'), expenseController.listSlaConfigs);
router.post('/sla-configs', authorize('ADMIN'), validateBody(slaConfigDtoSchema), expenseController.upsertSlaConfig);

router.get('/:id', expenseController.getById);
router.patch('/:id', validateBody(editClaimDtoSchema), expenseController.edit);
router.post('/:id/submit', expenseController.submit);
router.post('/:id/withdraw', expenseController.withdraw);

router.post(
  '/:id/line-items/:lineItemId/attachments',
  uploadReceipt.single('file'),
  expenseController.uploadAttachment
);

router.post('/:id/l1-action', authorize('L1_APPROVER'), validateBody(approvalActionDtoSchema), expenseController.actL1);
router.post('/:id/l2-action', authorize('L2_APPROVER'), validateBody(approvalActionDtoSchema), expenseController.actL2);
router.post('/:id/reassign', authorize('ADMIN'), validateBody(reassignDtoSchema), expenseController.reassign);
router.post('/:id/reimburse', authorize('FINANCE'), validateBody(reimburseDtoSchema), expenseController.markReimbursed);

export default router;
