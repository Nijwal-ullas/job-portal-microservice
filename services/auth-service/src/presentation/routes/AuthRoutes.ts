import { Router } from 'express';
import type { AuthController } from '../controllers/AuthController.js';
import type { RequestHandler } from 'express';

export const createAuthRoutes = (
  authController: AuthController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.post('/refresh', authController.refresh);
  router.post('/logout', authController.logout);

  router.get('/me', authenticate, (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Authenticated user details',
      data: res.locals.user,
    });
  });

  router.post('/verify-registration-otp', authController.verifyRegistrationOtp);
  router.post('/resend-registration-otp', authController.resendRegistrationOtpHandler);
  router.post('/forgot-password', authController.forgotPassword);
  router.post('/verify-reset-otp', authController.verifyResetOtp);
  router.post('/reset-password', authController.resetPassword);

  return router;
};
