import { httpServerHandler } from "cloudflare:node";
import app from "./app";
import { runWithRequestPrisma } from "./lib/prisma";

const WORKER_PORT = 3000;
app.listen(WORKER_PORT);

const handler = httpServerHandler({ port: WORKER_PORT });

const worker: ExportedHandler<Env> = {
  async fetch(request, env, ctx) {
    return runWithRequestPrisma(
      async () => await handler.fetch!(request, env, ctx),
      (promise) => ctx.waitUntil(promise)
    );
  },
};

export default worker;
