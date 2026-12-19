"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import PageHero from "../PageHero";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { withBase } from "@/lib/basePath";

type Thanks = Dictionary["booking"]["thanks"];

export default function ThanksMessage({ thanks, locale }: { thanks: Thanks; locale: Locale }) {
  const params = useSearchParams();
  const type = params.get("type");
  const sessionId = params.get("session_id");

  // Back from Stripe: confirm the payment straight away, in case Stripe's webhook is late
  useEffect(() => {
    if (!sessionId) return;
    fetch(withBase("/api/booking-confirm"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    }).catch(() => {});
  }, [sessionId]);

  const message =
    type === "applied"
      ? thanks.applied
      : type === "waitlist"
        ? thanks.waitlist
        : type === "masterclass"
          ? thanks.masterclass
          : type === "balance"
            ? thanks.balance
            : thanks.paid;
  const back =
    type === "masterclass"
      ? { href: `/${locale}/masterclass/`, label: thanks.backMasterclass }
      : { href: `/${locale}/book/retreats/`, label: thanks.back };
  return (
    <>
      <PageHero title={message.title} intro={message.text} />
      <section className="section booking-thanks">
        <div className="container">
          <a href={withBase(back.href)} className="btn btn--primary">
            {back.label}
          </a>
        </div>
      </section>
    </>
  );
}
