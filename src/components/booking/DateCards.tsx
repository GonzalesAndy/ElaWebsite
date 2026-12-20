import Rich from "../Rich";
import Photo from "../Photo";
import PlacesLeft from "./PlacesLeft";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { money, t, type BookableEvent } from "@/lib/events";
import { withBase } from "@/lib/basePath";
import { features } from "@/lib/features";

type Props = {
  events: BookableEvent[];
  locale: Locale;
  booking: Dictionary["booking"];
};

/**
 * The dated retreats or workshops on a product page: a big photo for each, then place, dates, price,
 * places left and the button to book. The card shows the first paragraph of the description; the whole
 * text is on the event's own booking page. While booking is switched off, only the dates show (no price or button).
 */
export default function DateCards({ events, locale, booking }: Props) {
  return (
    <ul className={`b-dates ${events.length === 1 ? "b-dates--single" : ""}`}>
      {events.map((event) => {
        const href = withBase(`/${locale}/book/${event.slug}/`);
        return (
          <li key={event.slug} className="b-date">
            {features.booking ? (
              <a href={href} className="b-date-photo grade" tabIndex={-1} aria-hidden="true">
                <Photo src={event.image} focus="50% 40%" sizes="(max-width: 760px) 100vw, 50vw" />
              </a>
            ) : (
              <div className="b-date-photo grade" aria-hidden="true">
                <Photo src={event.image} focus="50% 40%" sizes="(max-width: 760px) 100vw, 50vw" />
              </div>
            )}
            <div className="b-date-body">
              <p className="b-date-when">
                {t(event.dates, locale)}
                {event.example && <span className="example-badge">{booking.example}</span>}
              </p>
              <h3 className="h-h3 b-date-name">{t(event.region, locale)}</h3>
              <p className="b-date-text">
                <Rich text={t(event.text, locale).split("\n\n")[0]} />
              </p>
              {features.booking && (
                <div className="b-date-buy">
                  <span className="b-date-price">{money(event.price, locale)}</span>
                  <PlacesLeft slug={event.slug} places={event.places} labels={booking} />
                  <a href={href} className="btn btn--olive b-date-btn">
                    {event.mode === "apply" ? booking.apply : booking.book}
                  </a>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
