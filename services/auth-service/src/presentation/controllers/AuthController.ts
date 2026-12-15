import type { Request, Response } from 'express';

import { LoginUser } from '../../application/use-cases/LoginUser.js';
import { RefreshAccessToken } from '../../application/use-cases/RefreshAccessToken.js';
import { LogoutUser } from '../../application/use-cases/LogoutUser.js';
import { RequestRegistrationOtp } from '../../application/use-cases/RequestRegistrationOtp.js';
import { VerifyRegistrationOtp } from '../../application/use-cases/VerifyRegistrationOtp.js';
import { ResendRegistrationOtp } from '../../application/use-cases/ResendRegistrationOtp.js';
import { ForgotPassword } from '../../application/use-cases/ForgotPassword.js';
import { VerifyResetOtp } from '../../application/use-cases/VerifyResetOtp.js';
import { ResetPassword } from '../../application/use-cases/ResetPassword.js';

export class AuthController {
  constructor(
    private readonly requestRegistrationOtp: RequestRegistrationOtp,
    private readonly verifyRegistrationOtpUseCase: VerifyRegistrationOtp,
    private readonly loginUser: LoginUser,
    private readonly refreshAccessToken: RefreshAccessToken,
    private readonly logoutUser: LogoutUser,
    private readonly resendRegistrationOtp: ResendRegistrationOtp,
    private readonly forgotPasswordUseCase: ForgotPassword,
    private readonly verifyResetOtpUseCase: VerifyResetOtp,
    private readonly resetPasswordUseCase: ResetPassword
  ) {}

  register = async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, email, password, role } = req.body;

      if (!name || !email || !password || !role) {
        res.status(400).json({
          success: false,
          message: 'Name, email, password and role are required',
        });
        return;
      }

      if (!['WORKER', 'RECRUITER'].includes(role)) {
        res.status(400).json({
          success: false,
          message: 'Invalid registration role',
        });
        return;
      }

      await this.requestRegistrationOtp.execute({
        name,
        email,
        password,
        role,
      });

      res.status(200).json({
        success: true,
        message: 'Verification OTP sent to your email',
        data: {
          email: email.trim().toLowerCase(),
        },
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Registration request failed',
      });
    }
  };

  verifyRegistrationOtp = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, otp } = req.body;

      if (!email || !otp) {
        res.status(400).json({
          success: false,
          message: 'Email and OTP are required',
        });
        return;
      }

      const user = await this.verifyRegistrationOtpUseCase.execute({
        email,
        otp,
      });

      res.status(201).json({
        success: true,
        message: 'Email verified and registration completed successfully',
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'OTP verification failed',
      });
    }
  };

  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          message: 'Email and password are required',
        });
        return;
      }

      const result = await this.loginUser.execute({ email, password });
      const { refreshToken, ...responseData } = result;

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/auth',
      });

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: responseData,
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error instanceof Error ? error.message : 'Login failed',
      });
    }
  };

  refresh = async (req: Request, res: Response): Promise<void> => {
    try {
      const refreshToken = req.cookies?.refreshToken;

      if (!refreshToken) {
        res.status(401).json({
          success: false,
          message: 'Refresh token is missing. Please log in again',
        });
        return;
      }

      const result = await this.refreshAccessToken.execute(refreshToken);

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/auth',
      });

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        data: {
          accessToken: result.accessToken,
        },
      });
    } catch (error) {
      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/auth',
      });

      res.status(401).json({
        success: false,
        message: error instanceof Error ? error.message : 'Token refresh failed',
      });
    }
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    try {
      const refreshToken = req.cookies?.refreshToken;

      await this.logoutUser.execute(refreshToken);

      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/auth',
      });

      res.status(200).json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Logout failed',
      });
    }
  };

  resendRegistrationOtpHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email } = req.body;

      if (!email || typeof email !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Email is required',
        });
        return;
      }

      await this.resendRegistrationOtp.execute(email);

      res.status(200).json({
        success: true,
        message: 'A new verification OTP has been sent',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unable to resend OTP',
      });
    }
  };

  forgotPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email } = req.body;

      if (!email || typeof email !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Email is required',
        });
        return;
      }

      await this.forgotPasswordUseCase.execute(email);

      res.status(200).json({
        success: true,
        message: 'If an account exists for this email, a password reset OTP has been sent.',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unable to process request',
      });
    }
  };

  verifyResetOtp = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, otp } = req.body;

      if (!email || typeof email !== 'string' || !otp || typeof otp !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Email and OTP are required',
        });
        return;
      }

      const resetToken = await this.verifyResetOtpUseCase.execute({
        email,
        otp,
      });

      res.status(200).json({
        success: true,
        message: 'OTP verified successfully',
        data: { resetToken },
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'OTP verification failed',
      });
    }
  };

  resetPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, resetToken, newPassword } = req.body;

      if (
        !email ||
        typeof email !== 'string' ||
        !resetToken ||
        typeof resetToken !== 'string' ||
        !newPassword ||
        typeof newPassword !== 'string'
      ) {
        res.status(400).json({
          success: false,
          message: 'Email, reset token and new password are required',
        });
        return;
      }

      await this.resetPasswordUseCase.execute({
        email,
        resetToken,
        newPassword,
      });

      res.status(200).json({
        success: true,
        message: 'Password reset successfully. Please log in with your new password.',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Password reset failed',
      });
    }
  };
}
