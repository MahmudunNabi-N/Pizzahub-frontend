"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { CheckCircle2, CircleX, Clock3, LoaderCircle, RefreshCw } from "lucide-react";

type SubStatus = {
  subscriptionPlan?: string;
  subscriptionStatus?: string;
  paymentStatus?: string | null;
  subscriptionExpiresAt?: string | null;
  activatedAt?: string | null;
};

type Phase = "verifying" | "active" | "pending" | "failed";

const MAX_CHECKS = 25; // ~60s of polling at 2.5s intervals, then a clear pending state

export function PaymentVerifier() {
  const [data, setData] = useState<SubStatus | null>(null);
  const [phase, setPhase] = useState<Phase>("verifying");

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    const sessionId = new URLSearchParams(window.location.search).get("session_id");

    const check = async () => {
      let next: SubStatus | null = null;
      // First ask the server to verify this checkout session directly with
      // Stripe (ownership + paid status are checked server-side; the
      // success URL alone never activates anything). Then poll the real
      // subscription status while the webhook may still be in flight.
      if (tries === 0 && sessionId) {
        try {
          const r = await api<{ data: SubStatus }>("/subscriptions/verify-checkout-session", {
            method: "POST",
            authenticated: true,
            body: JSON.stringify({ sessionId }),
          });
          next = r.data;
        } catch {
          next = null; // fall through to status polling
        }
      }
      if (!next || next.subscriptionStatus !== "active") {
        try {
          const r = await api<{ data: SubStatus }>("/subscriptions/status", { authenticated: true });
          if (r.data) next = r.data;
        } catch {
          // keep previous data; retry below
        }
      }
      if (!alive) return;
      if (next) setData(next);
      if (next?.subscriptionStatus === "active" || next?.subscriptionPlan === "premium") {
        setPhase("active");
        return;
      }
      if (next?.subscriptionStatus === "failed" || next?.paymentStatus === "payment_failed") {
        setPhase("failed");
        return;
      }
      if (++tries < MAX_CHECKS) {
        timer = setTimeout(check, 2500);
      } else {
        setPhase("pending");
      }
    };

    void check();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const active = phase === "active";
  return (
    <section className="page-section">
      <div className="container narrow success-panel">
        {active ? (
          <div className="success-icon"><CheckCircle2 size={30} /></div>
        ) : phase === "failed" ? (
          <div className="cancel-icon"><CircleX size={28} /></div>
        ) : (
          <div className="cancel-icon">{phase === "verifying" ? <LoaderCircle className="spin" size={28} /> : <Clock3 size={28} />}</div>
        )}
        <span className="eyebrow">STRIPE CHECKOUT RETURN</span>
        <h1>
          {active ? <>Premium is <em>active.</em></> : phase === "failed" ? <>Payment <em>failed.</em></> : phase === "pending" ? <>Payment is <em>pending.</em></> : <>Payment is being <em>verified.</em></>}
        </h1>
        <p>
          {active
            ? `Your Premium subscription is active${data?.subscriptionExpiresAt ? ` until ${new Date(data.subscriptionExpiresAt).toLocaleDateString()}` : ""}. You can now publish unlimited active menu items.`
            : phase === "failed"
              ? "Stripe reported that this payment failed, so Premium was not activated and you have not been charged for a subscription. You can try again from the subscription page."
              : phase === "pending"
                ? "We have not received a verified Premium activation yet. If your payment completed, Stripe's webhook may still be processing — your subscription page will show Pending until it arrives. You can check again below."
                : "Stripe is confirming the payment. This page checks the real subscription status on the server; it never activates Premium by itself."}
        </p>
        <div className="success-actions">
          <Link className="btn btn-primary" href="/dashboard/vendor/subscription">View subscription</Link>
          <Link className="btn btn-outline" href="/dashboard/vendor">Vendor dashboard</Link>
          {(phase === "pending" || phase === "failed") && (
            <button type="button" className="btn btn-outline" onClick={() => window.location.reload()}>
              <RefreshCw size={15} /> Check again
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
