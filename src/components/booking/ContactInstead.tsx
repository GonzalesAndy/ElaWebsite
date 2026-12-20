import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { money, t, type BookableEvent } from "@/lib/events";
import { contactHref, phone } from "@/lib/contact";

type Props = {
  locale: Locale;
  labels: Dictionary["booking"];
  /** Heading; "Book your place" unless given. */
  title?: string;
  /** What the visitor was looking at (an event's slug or a product), already filled in on the contact form. */
  about?: string;
  /** Shows the price of each choice, which the booking form would otherwise show. */
  event?: BookableEvent;
};

/** In place of every payment while online payment is switched off (shop.json, payments.open): call or write to Elena. */
export default function ContactInstead({ locale, labels, title = labels.eyebrow, about, event }: Props) {
  // The same rule as the booking form: with a single question, each answer has its own whole price
  const option = event?.options.length === 1 ? event.options[0] : undefined;
  return (
    <div className="contact-form booking-contact">
      <h2 className="list-title">{title}</h2>
      {event && option && (
        <dl className="booking-contact-prices">
          {option.choices.map((choice) => (
            <div key={choice.id}>
              <dt>{t(choice.label, locale)}</dt>
              <dd>{money(event.price + choice.extra, locale)}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="booking-contact-way">
        <p>{labels.contact.phone}</p>
        <a href={`tel:${phone.replace(/\s/g, "")}`} className="booking-contact-phone">
          {phone}
        </a>
      </div>
      <div className="booking-contact-way">
        <p>{labels.contact.form}</p>
        <a href={contactHref(locale, about)} className="btn btn--olive">
          {labels.contact.button}
        </a>
      </div>
    </div>
  );
}
