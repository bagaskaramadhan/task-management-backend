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
  db: {
    host: dbHost,
    port: Number(dbPort),
    user: requireEnv('DB_USER'),
    password: requireEnv('DB_PASSWORD'),
    name: dbName,
    schema: dbSchema,
  },
  databaseUrl,
} as const;
