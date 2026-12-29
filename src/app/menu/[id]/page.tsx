import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import { ItemDetails } from "@/components/item-details";
// Item details are viewable without an account (approved items only, enforced
// by the API); ordering still requires a customer session in ItemDetails/API.
export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession();
  const role = (session?.user as unknown as { role?: string } | undefined)?.role || "customer";
  if (session && role === "admin") redirect("/dashboard/admin");
  const { id } = await params;
  return <ItemDetails id={id} />;
}
