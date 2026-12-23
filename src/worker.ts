import { httpServerHandler } from "cloudflare:node";
import app from "./app";

const WORKER_PORT = 3000;
app.listen(WORKER_PORT);

export default httpServerHandler({ port: WORKER_PORT });
