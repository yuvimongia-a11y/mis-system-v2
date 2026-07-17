import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { updateUserDtoSchema, resetPasswordDtoSchema, createDepartmentDtoSchema } from '../dto/user.dto';

const router = Router();
router.use(authenticate);

/**
 * @openapi
 * /api/users:
 *   get:
 *     tags: [Users]
 *     summary: List all users (Admin only), supports search/filter/pagination
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 */
router.get('/', authorize('ADMIN'), userController.list);
router.get('/departments', userController.listDepartments);
router.post('/departments', authorize('ADMIN'), validateBody(createDepartmentDtoSchema), userController.createDepartment);
router.get('/:id', authorize('ADMIN'), userController.getById);
router.patch('/:id', authorize('ADMIN'), validateBody(updateUserDtoSchema), userController.update);
router.post('/:id/reset-password', authorize('ADMIN'), validateBody(resetPasswordDtoSchema), userController.resetPassword);
router.post('/:id/deactivate', authorize('ADMIN'), userController.deactivate);

export default router;
