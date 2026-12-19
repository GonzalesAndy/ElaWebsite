"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { fill, money, t, type Translated } from "@/lib/events";
import { withBase } from "@/lib/basePath";
import Rich from "../Rich";
import StripeCheckout from "./StripeCheckout";

/*
 * Paying the rest of a booking: /api/balance checks the personal link and says what is still due, then opens
 * Stripe's payment form for exactly that amount, in the same panel as the booking's own payment step.
 */
type Labels = Dictionary["booking"];
type Info = { region: Translated; dates: Translated; total: number; paid: number; due: number };
type State =
  | { name: "loading" }
  | { name: "invalid" }
  | { name: "error" }
  | { name: "done"; info: Info }
  | { name: "stripe"; info: Info; clientSecret: string; publishableKey: string }
  | { name: "demo"; info: Info };

export default function BalancePay({ locale, labels }: { locale: Locale; labels: Labels }) {
  const params = useSearchParams();
  const b = params.get("b") ?? "";
  const token = params.get("t") ?? "";
  const [state, setState] = useState<State>({ name: "loading" });
  const [paying, setPaying] = useState(false);

  async function post(extra: Record<string, unknown> = {}) {
    const response = await fetch(withBase("/api/balance"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ b, t: token, locale, ...extra }),
    });
    if (response.status === 404) throw new Error("invalid");
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }

  useEffect(() => {
    if (!b || !token) return setState({ name: "invalid" });
    post()
      .then((result) => {
        if (result.clientSecret)
          setState({
            name: "stripe",
            info: result,
            clientSecret: result.clientSecret,
            publishableKey: result.publishableKey,
          });
        else if (result.demo) setState({ name: "demo", info: result });
        else if (result.due <= 0) setState({ name: "done", info: result });
        else setState({ name: "error" });
      })
      .catch((error) => setState(error.message === "invalid" ? { name: "invalid" } : { name: "error" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, token]);

  async function demoPay() {
    setPaying(true);
    try {
      const result = await post({ demoConfirm: true });
      if (result.ok) window.location.href = withBase(`/${locale}/book/thanks/?type=balance`);
    } catch {
      setState({ name: "error" });
    }
  }

  if (state.name === "invalid" || state.name === "error") {
    return <p className="booking-intro lead">{state.name === "invalid" ? labels.balance.invalid : labels.error}</p>;
  }
  if (state.name === "loading") return <p className="booking-intro">{labels.balance.loading}</p>;

  const { info } = state;
  return (
    <>
      <aside className="booking-summary">
        <p className="walk-dates">{t(info.dates, locale)}</p>
        <p className="walk-route">{t(info.region, locale)}</p>
        <dl className="booking-facts">
          <div>
            <dt>{labels.total}</dt>
            <dd>{money(info.total, locale)}</dd>
          </div>
          <div>
            <dt>{labels.balance.alreadyPaid}</dt>
            <dd>{money(info.paid, locale)}</dd>
          </div>
        </dl>
        {info.due > 0 && (
          <dl className="booking-sum">
            <div className="booking-sum-now">
              <dt>{labels.balance.due}</dt>
              <dd>{money(info.due, locale)}</dd>
            </div>
          </dl>
        )}
      </aside>

      <div className="booking">
        {state.name === "done" ? (
          <div className="contact-form booking-form booking-pay">
            <h2 className="list-title">
              <Rich text={labels.balance.done.title} />
            </h2>
            <p>{labels.balance.done.text}</p>
          </div>
        ) : (
          <div className="contact-form booking-form booking-pay">
            <div className="booking-pay-head">
              <h2 className="list-title">{labels.paymentTitle}</h2>
            </div>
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
                <p className="booking-demo-note">{labels.demoNote}</p>
                <button type="button" className="btn btn--primary" onClick={demoPay} disabled={paying}>
                  {paying ? labels.sending : fill(labels.demoPay, { amount: money(info.due, locale) })}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
