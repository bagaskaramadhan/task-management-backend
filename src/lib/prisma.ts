import { AsyncLocalStorage } from "node:async_hooks";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { env } from "../config/env";

interface RequestPrismaStore {
  client: PrismaClient;
  pool: pg.Pool;
}

const requestStorage = new AsyncLocalStorage<RequestPrismaStore>();

let defaultStore: RequestPrismaStore | null = null;

function createPrismaStore(maxConnections?: number): RequestPrismaStore {
  const pool = new pg.Pool({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.name,
    ...(maxConnections ? { max: maxConnections } : {}),
  });

  const adapter = new PrismaPg(pool, {
    schema: env.db.schema,
  });

  const client = new PrismaClient({ adapter });
  return { client, pool };
}

function getActiveClient(): PrismaClient {
  const store = requestStorage.getStore();
  if (store) {
    return store.client;
  }

  if (!defaultStore) {
    defaultStore = createPrismaStore();
  }

  return defaultStore.client;
}

/**
 * Runs an async operation with a request-scoped PrismaClient/pg.Pool so
 * Cloudflare Workers never share TCP sockets across different requests.
 */
export async function runWithRequestPrisma<T>(
  fn: () => Promise<T>,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<T> {
  const store = createPrismaStore(1);

  try {
    return await requestStorage.run(store, fn);
  } finally {
    const cleanup = store.pool.end().catch(() => {});
    if (waitUntil) {
      waitUntil(cleanup);
    } else {
      await cleanup;
    }
  }
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getActiveClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
