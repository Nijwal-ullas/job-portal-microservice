import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoUserRepository } from './infrastructure/repositories/MongoUserRepository.js';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from './infrastructure/security/JwtTokenService.js';
import { MongoRefreshTokenRepository } from './infrastructure/repositories/MongoRefreshTokenRepository.js';
import { Sha256RefreshTokenHasher } from './infrastructure/security/Sha256RefreshTokenHasher.js';

import { RegisterUser } from './application/use-cases/RegisterUser.js';
import { LoginUser } from './application/use-cases/LoginUser.js';
import { RefreshAccessToken } from './application/use-cases/RefreshAccessToken.js';
import { LogoutUser } from './application/use-cases/LogoutUser.js';
import { GetAllWorkers } from './application/use-cases/GetAllWorkers.js';
import { UpdateWorkerAccountStatus } from './application/use-cases/UpdateWorkerAccountStatus.js';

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

const passwordHasher = new BcryptPasswordHasher();
const refreshTokenHasher = new Sha256RefreshTokenHasher();
const tokenService = new JwtTokenService();

const authenticate = createAuthenticateMiddleware(tokenService);

const registerUser = new RegisterUser(userRepository, passwordHasher);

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

const authController = new AuthController(registerUser, loginUser, refreshAccessToken, logoutUser);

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
