import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} wajib diisi`);
  }
  return value;
}

const dbUser = encodeURIComponent(requireEnv('DB_USER'));
const dbPassword = encodeURIComponent(requireEnv('DB_PASSWORD'));
const dbHost = requireEnv('DB_HOST');
const dbPort = process.env.DB_PORT || '5432';
const dbName = requireEnv('DB_NAME');
const dbSchema = process.env.DB_SCHEMA || 'task_management';

const databaseUrl = `postgresql://${dbUser}:${dbPassword}@${dbHost}:${dbPort}/${dbName}?schema=${dbSchema}`;

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  db: {
    host: dbHost,
    port: Number(dbPort),
    user: requireEnv('DB_USER'),
    password: requireEnv('DB_PASSWORD'),
    name: dbName,
    schema: dbSchema,
  },
  jwt: {
    secret: requireEnv('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.REFRESH_TOKEN_SECRET || requireEnv('JWT_SECRET'),
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      `http://localhost:${Number(process.env.PORT) || 3000}/api/management/users/auth/google/callback`,
  },
  frontendUrl: process.env.FRONTEND_URL || '',
  databaseUrl,
} as const;

// testing