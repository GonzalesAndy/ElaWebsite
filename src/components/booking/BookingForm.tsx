"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { fill, money, t, type BookableEvent } from "@/lib/events";
import { withBase } from "@/lib/basePath";
import { usePlacesLeft } from "./usePlaces";
import StripeCheckout from "./StripeCheckout";

/*
 * Booking, application or waiting list for one event, all on this page.
 *   book     → /api/book creates a Stripe Checkout Session, and Stripe's card form (Embedded Checkout) takes the
 *              form's place as its second step, in the same panel; "Change my details" goes back. In preview
 *              mode (BOOKING_DEMO on the worker) a stand-in replaces it.
 *   apply    → /api/book emails the application to Elena; she replies and arranges payment herself.
 *   waitlist → when no places are left, the same form puts the visitor on the waiting list.
 */

type Labels = Dictionary["booking"];
type Props = { event: BookableEvent; locale: Locale; labels: Labels; terms: string };
type Step =
  | { name: "form" }
  | { name: "stripe"; clientSecret: string; publishableKey: string }
  | { name: "demo"; amount: number };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function BookingForm({ event, locale, labels, terms }: Props) {
  const left = usePlacesLeft(event.slug);
  const full = left !== undefined && left <= 0;
  const type = full ? "waitlist" : event.mode === "apply" ? "apply" : "book";

  const [choices, setChoices] = useState<Record<string, string>>(() =>
    Object.fromEntries(event.options.map((option) => [option.id, option.choices[0]?.id ?? ""])),
  );
  const [payment, setPayment] = useState<"deposit" | "full">(event.deposit > 0 ? "deposit" : "full");
  const [step, setStep] = useState<Step>({ name: "form" });
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "full">("idle");
  const formRef = useRef<HTMLFormElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // The payment step keeps the form's height, so the panel doesn't jump while Stripe loads.
  const [formHeight, setFormHeight] = useState<number>();
  const switched = useRef(false);

  // Each switch between the two steps brings the top of the panel into view.
  useEffect(() => {
    if (!switched.current) return;
    const target = step.name === "form" ? formRef.current : panelRef.current;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }, [step.name]);

  function goTo(next: Step) {
    if (next.name !== "form") setFormHeight(formRef.current?.offsetHeight);
    switched.current = true;
    setStep(next);
  }

  function backToForm() {
    setStatus("idle");
    goTo({ name: "form" });
  }

  const total = useMemo(
    () =>
      event.price +
      event.options.reduce((sum, option) => {
        const choice = option.choices.find((c) => c.id === choices[option.id]);
        return sum + (choice?.extra ?? 0);
      }, 0),
    [event, choices],
  );
  const dueNow = payment === "deposit" ? Math.min(event.deposit, total) : total;
  const thanks = (kind: string) => withBase(`/${locale}/book/thanks/?type=${kind}&event=${event.slug}`);

  function body(extra: Record<string, unknown> = {}) {
    const data = new FormData(formRef.current!);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    return {
      event: event.slug,
      type,
      locale,
      name: field("name"),
      email: field("email"),
      phone: field("phone"),
      notes: field("notes"),
      company: field("company"), // honeypot
      acceptTerms: data.get("acceptTerms") === "on",
      choices,
      payment,
      ...extra,
    };
  }

  async function send(payload: Record<string, unknown>) {
    setStatus("sending");
    try {
      const response = await fetch(withBase("/api/book"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 409) return setStatus("full");
      if (!response.ok) return setStatus("error");
      return result as {
        ok?: boolean;
        demo?: boolean;
        amount?: number;
        clientSecret?: string;
        publishableKey?: string;
      };
    } catch {
      setStatus("error");
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = body();
    if (payload.company) return; // bots
    if (!payload.name || !emailPattern.test(payload.email) || (type === "book" && !payload.acceptTerms)) {
      return setStatus("error");
    }
    const result = await send(payload);
    if (!result) return;
    if (result.clientSecret && result.publishableKey) {
      setStatus("idle");
      goTo({ name: "stripe", clientSecret: result.clientSecret, publishableKey: result.publishableKey });
    } else if (result.demo) {
      setStatus("idle");
      goTo({ name: "demo", amount: result.amount ?? dueNow });
    } else if (result.ok) {
      window.location.href = thanks(type === "waitlist" ? "waitlist" : "applied");
    }
  }

  async function demoPay() {
    const result = await send(body({ demoConfirm: true }));
    if (result?.ok) window.location.href = thanks("paid");
  }

  const pending = status === "sending";
  const submitLabel =
    type === "book" ? labels.continue : type === "apply" ? labels.sendApplication : labels.sendWaitlist;

  return (
    <div className="booking">
      {type !== "book" && (
        <p className="booking-intro lead">{type === "apply" ? labels.applyIntro : labels.waitlistIntro}</p>
      )}

      <form ref={formRef} className="contact-form booking-form" onSubmit={onSubmit} hidden={step.name !== "form"}>
        <fieldset className="booking-fieldset">
          {type !== "waitlist" && event.options.length > 0 && (
            <div className="booking-group">
              <h2 className="list-title">{labels.choicesTitle}</h2>
              {event.options.map((option) => (
                <div key={option.id} className="booking-option" role="radiogroup" aria-label={t(option.label, locale)}>
                  <p className="booking-option-label">{t(option.label, locale)}</p>
                  {option.choices.map((choice) => (
                    <label key={choice.id} className="choice">
                      <input
                        type="radio"
                        name={`option-${option.id}`}
                        checked={choices[option.id] === choice.id}
                        onChange={() => setChoices((current) => ({ ...current, [option.id]: choice.id }))}
                      />
                      <span>{t(choice.label, locale)}</span>
                      {choice.extra > 0 && (
                        <span className="choice-extra">
                          {fill(labels.extra, { amount: money(choice.extra, locale) })}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}

          <div className="booking-group">
            <h2 className="list-title">{labels.detailsTitle}</h2>
            <div className="field-row">
              <div className="field">
                <label htmlFor="name">{labels.name}</label>
                <input id="name" name="name" autoComplete="name" required />
              </div>
              <div className="field">
                <label htmlFor="email">{labels.email}</label>
                <input id="email" name="email" type="email" autoComplete="email" required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="phone">{labels.phone}</label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" />
            </div>
            {type !== "waitlist" && (
              <div className="field">
                <label htmlFor="notes">{labels.notes}</label>
                <textarea id="notes" name="notes" rows={3} />
              </div>
            )}
            <div className="honeypot" aria-hidden="true">
              <label htmlFor="company">Company</label>
              <input id="company" name="company" tabIndex={-1} autoComplete="off" />
            </div>
          </div>

          {type === "book" && (
            <div className="booking-group">
              <h2 className="list-title">{labels.paymentTitle}</h2>
              {event.deposit > 0 && (
                <div role="radiogroup" aria-label={labels.paymentTitle}>
                  <label className="choice">
                    <input
                      type="radio"
                      name="payment"
                      checked={payment === "deposit"}
                      onChange={() => setPayment("deposit")}
                    />
                    <span>
                      {fill(labels.payDeposit, {
                        deposit: money(event.deposit, locale),
                        rest: money(total - event.deposit, locale),
                      })}
                    </span>
                  </label>
                  <label className="choice">
                    <input
                      type="radio"
                      name="payment"
                      checked={payment === "full"}
                      onChange={() => setPayment("full")}
                    />
                    <span>{fill(labels.payFull, { total: money(total, locale) })}</span>
                  </label>
                </div>
              )}
              <dl className="booking-sum">
                <div>
                  <dt>{labels.total}</dt>
                  <dd>{money(total, locale)}</dd>
                </div>
                <div className="booking-sum-now">
                  <dt>{labels.dueNow}</dt>
                  <dd>{money(dueNow, locale)}</dd>
                </div>
              </dl>

              <details className="booking-terms">
                <summary>{labels.termsTitle}</summary>
                <p>{terms}</p>
              </details>
              <label className="choice">
                <input type="checkbox" name="acceptTerms" required />
                <span>{labels.acceptTerms}</span>
              </label>
            </div>
          )}

          <div className="form-footer">
            <p className="form-note">
              <a href={withBase(`/${locale}/privacy/`)}>{labels.privacy}</a>
            </p>
            <button type="submit" className="btn btn--primary" disabled={pending}>
              {pending ? labels.sending : submitLabel}
            </button>
          </div>
        </fieldset>

        <p role="status" className="form-error">
          {status === "error" ? labels.error : status === "full" ? labels.fullError : ""}
        </p>
      </form>

      {step.name !== "form" && (
        <div ref={panelRef} className="contact-form booking-form booking-pay" style={{ minHeight: formHeight }}>
          <div className="booking-pay-head">
            <h2 className="list-title">{labels.paymentTitle}</h2>
            <button type="button" className="booking-pay-back" onClick={backToForm}>
              <span aria-hidden="true">← </span>
              {labels.changeDetails}
            </button>
          </div>
          {status === "error" && <p className="form-error">{labels.error}</p>}
          {status === "full" && <p className="form-error">{labels.fullError}</p>}
          {step.name === "stripe" && (
            <StripeCheckout
              clientSecret={step.clientSecret}
              publishableKey={step.publishableKey}
              onError={() => setStatus("error")}
              className="booking-checkout"
            />
          )}
          {step.name === "demo" && (
            <div className="booking-demo">
              <p className="booking-demo-note">{labels.demoNote}</p>
              <div className="demo-card" aria-hidden="true">
                <span>4242 4242 4242 4242</span>
                <span>12 / 30</span>
                <span>123</span>
              </div>
              <button type="button" className="btn btn--primary" onClick={demoPay} disabled={pending}>
                {pending ? labels.sending : fill(labels.demoPay, { amount: money(step.amount, locale) })}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
