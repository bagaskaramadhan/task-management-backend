import "dotenv/config";
import { defineConfig } from "prisma/config";

const user = encodeURIComponent(process.env.DB_USER || "postgres");
const password = encodeURIComponent(process.env.DB_PASSWORD || "");
const host = process.env.DB_HOST || "localhost";
const port = process.env.DB_PORT || "5432";
const database = process.env.DB_NAME || "taskmanagement_db";
const schema = process.env.DB_SCHEMA || "task_management";

const databaseUrl =
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL ||
  `postgresql://${user}:${password}@${host}:${port}/${database}?schema=${schema}`;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    directory: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
