import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const getValue = (name: string, localDefault?: string): string => {
  const value = process.env[name]?.trim();

  if (value) {
    return value;
  }

  if (!isProduction && localDefault) {
    return localDefault;
  }

  throw new Error(`Missing required environment variable: ${name}`);
};

const getServiceUrl = (name: string, localDefault: string): string => {
  const value = getValue(name, localDefault);

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL.`);
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`${name} must use HTTP or HTTPS.`);
  }

  if (url.username || url.password) {
    throw new Error(`${name} must not contain URL credentials.`);
  }

  return url.toString().replace(/\/+$/, '');
};

const getClientUrl = (): string => {
  const value = getValue('CLIENT_URL', 'http://localhost:5173');

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error('CLIENT_URL must be a valid URL.');
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('CLIENT_URL must use HTTP or HTTPS.');
  }

  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('CLIENT_URL must contain only the frontend origin.');
  }

  return url.origin;
};

const getPort = (): number => {
  const value = process.env.PORT?.trim() || '4010';
  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  return port;
};

export const gatewayConfig = Object.freeze({
  port: getPort(),
  clientUrl: getClientUrl(),

  authServiceUrl: getServiceUrl('AUTH_SERVICE_URL', 'http://localhost:4015'),
  profileServiceUrl: getServiceUrl('PROFILE_SERVICE_URL', 'http://localhost:4020'),
  jobServiceUrl: getServiceUrl('JOB_SERVICE_URL', 'http://localhost:4025'),
  applicationServiceUrl: getServiceUrl('APPLICATION_URL', 'http://localhost:4030'),
  atsServiceUrl: getServiceUrl('ATS_SERVICE_URL', 'http://localhost:4040'),
  aiInterviewServiceUrl: getServiceUrl('AI_INTERVIEW_SERVICE_URL', 'http://localhost:4045'),
  messageServiceUrl: getServiceUrl('MESSAGE_SERVICE_URL', 'http://localhost:4060'),
  notificationServiceUrl: getServiceUrl('NOTIFICATION_SERVICE_URL', 'http://localhost:4070'),

  jwtAccessSecret: getValue('JWT_ACCESS_SECRET'),
  internalServiceSecret: getValue('INTERNAL_SERVICE_SECRET'),
});
