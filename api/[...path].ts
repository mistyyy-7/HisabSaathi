import type { IncomingMessage, ServerResponse } from "node:http";
import { api } from "../backend/api";

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return api(req, res);
}
