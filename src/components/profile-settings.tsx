"use client";
import { useState } from "react";
import { useSession, authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import { LoaderCircle, Save } from "lucide-react";

type SessionUser = { name?: string; email?: string; image?: string | null; role?: string; businessName?: string };

export function ProfileSettings() {
  const { data } = useSession();
  const user = data?.user as unknown as SessionUser | undefined;
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [busy, setBusy] = useState(false);

  // Seed the form from the session once it loads (render-time adjustment
  // instead of an effect synchronizing state).
  const seedKey = user ? `${user.name || ""}|${user.image || ""}|${user.businessName || ""}` : "";
  const [seededKey, setSeededKey] = useState("");
  if (user && seedKey !== seededKey) {
    setSeededKey(seedKey);
    setName(user.name || "");
    setImage(user.image || "");
    setBusinessName(user.businessName || "");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await authClient.updateUser({ name, image: image || null, businessName: businessName || undefined } as Parameters<typeof authClient.updateUser>[0]);
      if (r.error) throw new Error(r.error.message);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page-section">
      <div className="container narrow">
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1>Profile <em>settings.</em></h1>
        <form className="dashboard-form" onSubmit={save}>
          <label>Full name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Email<input disabled value={user?.email || ""} /></label>
          <label>Profile image URL (optional)<input type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." /></label>
          {user?.role === "vendor" && <label>Restaurant name<input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Your restaurant" /></label>}
          <p className="muted">Role, Premium subscription and account security settings are managed by PizzaHub and cannot be changed here.</p>
          <button className="btn btn-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Save size={16} />} Save changes</button>
        </form>
      </div>
    </section>
  );
}
