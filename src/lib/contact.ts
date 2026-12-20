import type { Locale } from "@/i18n/config";
import { withBase } from "@/lib/basePath";

/** Elena's phone number, shown where online payment is switched off. */
export const phone = "+43 699 15003207";

/** The contact form on the home page; `about` (an event's slug or a product) says what to fill in for the visitor. */
export const contactHref = (locale: Locale, about?: string) =>
  withBase(`/${locale}/${about ? `?about=${about}` : ""}#contact`);

/** What the contact form fills in for each `about`: the option in "What are you curious about?", and a first line. */
export type ContactTopics = Record<string, { interest: number; message?: string }>;
