import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
export async function getServerSession() { return auth.api.getSession({ headers: await headers() }); }
export async function requireRole(role?: "customer" | "vendor" | "admin") {
  const session = await getServerSession();
  if (!session) redirect("/sign-in");
  const current = session.user as typeof session.user & { role?: string; isBlocked?: boolean };
  if (current.isBlocked) redirect("/account-blocked");
  const currentRole = current.role || "customer";
  if (role && currentRole !== role) redirect(`/dashboard/${currentRole}`);
  return session;
}
