"use client";

import { useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { fill, money } from "@/lib/events";
import { withBase } from "@/lib/basePath";
import StripeCheckout from "./StripeCheckout";

/*
 * "Join" button for the masterclass: opens Stripe's payment form in a dialog over the page (/api/buy).
 * The price comes from src/content/shop.json (admin page). In preview mode a stand-in replaces Stripe's form.
 */
type Labels = {
  title: string;
  close: string;
  sending: string;
  error: string;
  demoTitle: string;
  demoNote: string;
  demoPay: string;
};
type State =
  | { name: "idle" | "loading" | "error" }
  | { name: "stripe"; clientSecret: string; publishableKey: string }
  | { name: "demo"; amount: number };

type Props = { locale: Locale; label: string; labels: Labels; buttonClassName?: string };

export default function MasterclassCheckout({ locale, label, labels, buttonClassName = "btn btn--primary" }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ name: "idle" });

  async function request(extra: Record<string, unknown> = {}) {
    const response = await fetch(withBase("/api/buy"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ product: "masterclass", locale, ...extra }),
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }

  async function open() {
    dialog.current?.showModal();
    if (state.name === "stripe" || state.name === "demo") return; // reopened: keep the same checkout
    setState({ name: "loading" });
    try {
      const result = await request();
      if (result.clientSecret) setState({ name: "stripe", clientSecret: result.clientSecret, publishableKey: result.publishableKey });
      else if (result.demo) setState({ name: "demo", amount: result.amount });
      else setState({ name: "error" });
    } catch {
      setState({ name: "error" });
    }
  }

  async function demoPay() {
    setState({ name: "loading" });
    try {
      const result = await request({ demoConfirm: true });
      if (result.ok) window.location.href = withBase(`/${locale}/book/thanks/?type=masterclass`);
    } catch {
      setState({ name: "error" });
    }
  }

  return (
    <>
      <button type="button" className={buttonClassName} onClick={open}>
        {label}
      </button>
      <dialog
        ref={dialog}
        className="checkout-dialog"
        aria-label={labels.title}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="checkout-dialog-head">
          <h2 className="list-title">{labels.title}</h2>
          <form method="dialog">
            <button className="checkout-dialog-close" aria-label={labels.close}>
              ×
            </button>
          </form>
        </div>
        {state.name === "loading" && <p className="checkout-dialog-note">{labels.sending}</p>}
        {state.name === "error" && <p className="form-error">{labels.error}</p>}
        {state.name === "stripe" && (
          <StripeCheckout
            clientSecret={state.clientSecret}
            publishableKey={state.publishableKey}
            onError={() => setState({ name: "error" })}
            className="booking-checkout"
          />
        )}
        {state.name === "demo" && (
          <div className="booking-demo">
            <h3 className="list-title">{labels.demoTitle}</h3>
            <p className="booking-demo-note">{labels.demoNote}</p>
            <div className="demo-card" aria-hidden="true">
              <span>4242 4242 4242 4242</span>
              <span>12 / 30</span>
              <span>123</span>
            </div>
            <button type="button" className="btn btn--primary" onClick={demoPay}>
              {fill(labels.demoPay, { amount: money(state.amount, locale) })}
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
