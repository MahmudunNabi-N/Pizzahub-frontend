import { auth, authConfigError } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

// Fail closed at request time (never at build/import time) when required
// production env vars are missing, with an actionable message instead of
// silently using placeholder configuration.
function misconfigured() {
  return Response.json({ success: false, message: authConfigError }, { status: 503 });
}

export const GET = (req: Parameters<typeof handlers.GET>[0]) =>
  authConfigError ? misconfigured() : handlers.GET(req);

export const POST = (req: Parameters<typeof handlers.POST>[0]) =>
  authConfigError ? misconfigured() : handlers.POST(req);
