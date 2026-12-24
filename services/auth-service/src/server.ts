import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoUserRepository } from './infrastructure/repositories/MongoUserRepository.js';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from './infrastructure/security/JwtTokenService.js';
import { MongoRefreshTokenRepository } from './infrastructure/repositories/MongoRefreshTokenRepository.js';
import { Sha256RefreshTokenHasher } from './infrastructure/security/Sha256RefreshTokenHasher.js';
import { MongoOtpChallengeRepository } from './infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from './infrastructure/security/OtpService.js';
import { EmailService } from './infrastructure/email/EmailService.js';

import { LoginUser } from './application/use-cases/LoginUser.js';
import { RefreshAccessToken } from './application/use-cases/RefreshAccessToken.js';
import { LogoutUser } from './application/use-cases/LogoutUser.js';
import { GetAllWorkers } from './application/use-cases/GetAllWorkers.js';
import { UpdateWorkerAccountStatus } from './application/use-cases/UpdateWorkerAccountStatus.js';
import { RequestRegistrationOtp } from './application/use-cases/RequestRegistrationOtp.js';
import { VerifyRegistrationOtp } from './application/use-cases/VerifyRegistrationOtp.js';
import { ResendRegistrationOtp } from './application/use-cases/ResendRegistrationOtp.js';
import { ForgotPassword } from './application/use-cases/ForgotPassword.js';
import { VerifyResetOtp } from './application/use-cases/VerifyResetOtp.js';
import { ResetPassword } from './application/use-cases/ResetPassword.js';

import { AuthController } from './presentation/controllers/AuthController.js';
import { AdminWorkerController } from './presentation/controllers/AdminWorkerController.js';

import { createAuthRoutes } from './presentation/routes/AuthRoutes.js';
import { createAdminWorkerRoutes } from './presentation/routes/AdminWorkerRoutes.js';

import { createAuthenticateMiddleware } from './presentation/middlewares/authenticate.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4015;

app.use(express.json());
app.use(cookieParser());

const userRepository = new MongoUserRepository();
const refreshTokenRepository = new MongoRefreshTokenRepository();
const otpRepository = new MongoOtpChallengeRepository();

const passwordHasher = new BcryptPasswordHasher();
const refreshTokenHasher = new Sha256RefreshTokenHasher();
const tokenService = new JwtTokenService();

const otpService = new OtpService();
const emailService = new EmailService();

const authenticate = createAuthenticateMiddleware(tokenService);

const requestRegistrationOtp = new RequestRegistrationOtp(
  userRepository,
  passwordHasher,
  otpRepository,
  otpService,
  emailService
);

const verifyRegistrationOtp = new VerifyRegistrationOtp(userRepository, otpRepository, otpService);

const loginUser = new LoginUser(
  userRepository,
  passwordHasher,
  tokenService,
  refreshTokenRepository,
  refreshTokenHasher
);

const refreshAccessToken = new RefreshAccessToken(
  userRepository,
  refreshTokenRepository,
  tokenService,
  refreshTokenHasher
);

const logoutUser = new LogoutUser(refreshTokenRepository, refreshTokenHasher);

const resendRegistrationOtp = new ResendRegistrationOtp(otpRepository, otpService, emailService);

const forgotPassword = new ForgotPassword(userRepository, otpRepository, otpService, emailService);

const verifyResetOtp = new VerifyResetOtp(otpRepository, otpService);

const resetPassword = new ResetPassword(
  userRepository,
  refreshTokenRepository,
  otpRepository,
  otpService,
  passwordHasher
);

const authController = new AuthController(
  requestRegistrationOtp,
  verifyRegistrationOtp,
  loginUser,
  refreshAccessToken,
  logoutUser,
  resendRegistrationOtp,
  forgotPassword,
  verifyResetOtp,
  resetPassword
);

const getAllWorkers = new GetAllWorkers(userRepository);

const updateWorkerAccountStatus = new UpdateWorkerAccountStatus(userRepository);

const adminWorkerController = new AdminWorkerController(getAllWorkers, updateWorkerAccountStatus);

app.use('/auth', createAuthRoutes(authController, authenticate));

app.use('/auth/admin', createAdminWorkerRoutes(adminWorkerController, authenticate));

app.get('/internal/users/:userId/status', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const providedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || providedSecret !== internalSecret) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized internal service request',
      });
      return;
    }

    const user = await userRepository.findById(req.params.userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        accountStatus: user.accountStatus,
      },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: 'Unable to verify account status',
    });
  }
});

app.get('/internal/users/admins', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const providedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || providedSecret !== internalSecret) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized internal service request',
      });
      return;
    }

    const admins = await userRepository.findAllByRole('ADMIN');

    const activeAdmins = admins
      .filter((admin) => admin.accountStatus === 'ACTIVE')
      .map((admin) => ({
        userId: admin.id,
      }));

    res.status(200).json({
      success: true,
      data: activeAdmins,
    });
  } catch (error) {
    console.error('Internal admin lookup error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve admin users',
    });
  }
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Auth Service is running',
  });
});

const startServer = async (): Promise<void> => {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Auth Service running on port ${PORT}`);
  });
};

startServer();
