import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validateBody } from '../middleware/validate.middleware';
import { loginDtoSchema, registerDtoSchema, refreshDtoSchema } from '../dto/auth.dto';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login with email and password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: OK }
 */
router.post('/login', validateBody(loginDtoSchema), authController.login);

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user (Admin only)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 */
router.post(
  '/register',
  authenticate,
  authorize('ADMIN'),
  validateBody(registerDtoSchema),
  authController.register
);

router.post('/refresh', validateBody(refreshDtoSchema), authController.refresh);
router.post('/logout', validateBody(refreshDtoSchema), authController.logout);
router.get('/me', authenticate, authController.me);

export default router;
