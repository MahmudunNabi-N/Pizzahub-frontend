import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, authConfigError } from "@/lib/auth";
export async function getServerSession() {
  // Missing production server config: treat as signed out (pages redirect
  // to /sign-in) instead of throwing during render.
  if (authConfigError) return null;
  return auth.api.getSession({ headers: await headers() });
}
export async function requireRole(role?: "customer" | "vendor" | "admin") {
  const session = await getServerSession();
  if (!session) redirect("/sign-in");
  const current = session.user as typeof session.user & { role?: string; isBlocked?: boolean };
  if (current.isBlocked) redirect("/account-blocked");
  const currentRole = current.role || "customer";
  if (role && currentRole !== role) redirect(`/dashboard/${currentRole}`);
  return session;
}
