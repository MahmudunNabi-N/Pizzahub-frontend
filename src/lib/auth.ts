import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { mongoDb } from "./db";

// Production URL resolution: explicit BETTER_AUTH_URL first, then Vercel's
// system variables (VERCEL_PROJECT_PRODUCTION_URL on production deployments,
// VERCEL_URL on previews), then NEXT_PUBLIC_SITE_URL. The localhost fallback
// is only a construction-time placeholder for non-Vercel/dev environments;
// in production the auth route refuses requests while configuration is
// missing (see authConfigError), so the placeholder is never actually used
// to sign sessions or serve OAuth callbacks in production.
//
// IMPORTANT: this module must not throw at import time. Next.js evaluates
// route modules during "Collecting page data" at build (e.g. on Vercel,
// where env vars may be absent), and a top-level throw fails the whole
// build with "Failed to collect configuration for /api/auth/[...all]".
// Missing production config is therefore reported via authConfigError and
// enforced at request time by the auth route handler.
const isProduction = process.env.NODE_ENV === "production";
const vercelProductionOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;
const vercelPreviewOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const baseURL =
  process.env.BETTER_AUTH_URL || vercelProductionOrigin || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const configuredSecret = process.env.BETTER_AUTH_SECRET || "";
const authSecret =
  configuredSecret ||
  (isProduction
    ? "build-time-placeholder-secret-never-used-at-runtime-in-production"
    : "development-only-secret-change-me-before-deployment-123456");

const missingProductionVars: string[] = [];
if (isProduction) {
  if (!configuredSecret) missingProductionVars.push("BETTER_AUTH_SECRET");
  if (!process.env.MONGODB_URI) missingProductionVars.push("MONGODB_URI");
  if (!process.env.BETTER_AUTH_URL && !vercelProductionOrigin && !process.env.NEXT_PUBLIC_SITE_URL) {
    missingProductionVars.push("BETTER_AUTH_URL");
  }
}
export const authConfigError: string | null =
  missingProductionVars.length > 0
    ? `Server misconfiguration: missing required environment variable(s): ${missingProductionVars.join(", ")}. ` +
      "Set them in the deployment environment (on Vercel: Project Settings → Environment Variables, Production scope) and redeploy."
    : null;

export const auth = betterAuth({
  appName: "PizzaHub",
  baseURL,
  secret: authSecret,
  database: mongodbAdapter(mongoDb),
  trustedOrigins: [...new Set([baseURL, ...(vercelPreviewOrigin ? [vercelPreviewOrigin] : [])])],
  user: {
    modelName: "users",
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "customer", input: true },
      isBlocked: { type: "boolean", required: false, defaultValue: false, input: false },
      businessName: { type: "string", required: false, input: true },
      subscriptionPlan: { type: "string", required: false, defaultValue: "free", input: false },
      subscriptionExpiresAt: { type: "date", required: false, input: false }
    }
  },
  emailAndPassword: { enabled: true, minPasswordLength: 6 },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    // Better Auth's built-in defaults throttle sign-up/sign-in very tightly
    // (429 after a handful of attempts), which breaks normal account flows
    // on a shared NAT/demo IP. Keep a still-protective 20/min/IP allowance.
    customRules: {
      "/sign-up/email": { window: 60, max: 20 },
      "/sign-in/email": { window: 60, max: 20 },
    },
  },
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } } : {})
  },
  hooks: { before: createAuthMiddleware(async (ctx) => {
    if (ctx.path === "/sign-up/email") {
      const body = (ctx.body || {}) as { password?: string; role?: string; businessName?: string };
      const password = String(body.password || "");
      if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
        throw new APIError("BAD_REQUEST", { message: "Password must be at least 6 characters and include one uppercase and one lowercase letter." });
      }
      if (body.role === "vendor" && !String(body.businessName || "").trim()) {
        throw new APIError("BAD_REQUEST", { message: "Restaurant / business name is required for vendor accounts." });
      }
    }
  }) },
  databaseHooks: {
    user: {
      create: { before: async (user) => {
        const rest: Record<string, unknown> = { ...(user as Record<string, unknown>) };
        delete rest.subscriptionExpiresAt;
        const requested = rest.role as string | undefined;
        // Public sign-up can only ever create a customer or a vendor: never
        // an admin, and never with a pre-set subscription or block state.
        return { data: { ...rest, role: requested === "vendor" ? "vendor" : "customer", isBlocked: false, subscriptionPlan: "free" } };
      } },
      update: { before: async (user) => {
        // Profile updates must never change protected fields, even if the
        // client sends them (role / isBlocked / subscription* are stripped).
        const rest: Record<string, unknown> = { ...(user as Record<string, unknown>) };
        delete rest.role;
        delete rest.isBlocked;
        delete rest.subscriptionPlan;
        delete rest.subscriptionExpiresAt;
        return { data: rest };
      } }
    }
  },
  plugins: [jwt(), nextCookies()]
});
