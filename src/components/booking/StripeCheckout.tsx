"use client";

import { useEffect, useRef } from "react";

/*
 * Stripe's payment form (Embedded Checkout), shown inside our page. The worker creates the Checkout Session
 * and hands over its client secret; card details go straight to Stripe and never touch the site.
 */
type EmbeddedCheckout = { mount(element: HTMLElement): void; destroy(): void };

declare global {
  interface Window {
    Stripe?: (key: string) => Record<
      "createEmbeddedCheckoutPage" | "initEmbeddedCheckout",
      ((options: { clientSecret: string }) => Promise<EmbeddedCheckout>) | undefined
    >;
  }
}

function loadStripe() {
  if (window.Stripe) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://js.stripe.com/v3/";
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.append(script);
  });
}

type Props = { clientSecret: string; publishableKey: string; onError: () => void; className?: string };

export default function StripeCheckout({ clientSecret, publishableKey, onError, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    let checkout: EmbeddedCheckout | undefined;
    let cancelled = false;
    loadStripe()
      .then(() => {
        // createEmbeddedCheckoutPage replaced initEmbeddedCheckout in newer Stripe.js versions
        const stripe = window.Stripe!(publishableKey);
        const create = stripe.createEmbeddedCheckoutPage ?? stripe.initEmbeddedCheckout;
        if (!create) throw new Error("Stripe embedded checkout unavailable");
        return create.call(stripe, { clientSecret });
      })
      .then((instance) => {
        if (cancelled || !ref.current) return instance.destroy();
        checkout = instance;
        instance.mount(ref.current);
      })
      .catch(() => onErrorRef.current());
    return () => {
      cancelled = true;
      checkout?.destroy();
    };
  }, [clientSecret, publishableKey]);

  return <div ref={ref} className={className} />;
}
