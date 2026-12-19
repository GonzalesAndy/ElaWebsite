import Rich from "../Rich";
import PlacesLeft from "./PlacesLeft";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { money, t, type BookableEvent } from "@/lib/events";
import { withBase } from "@/lib/basePath";
import { features } from "@/lib/features";

type Props = { events: BookableEvent[]; locale: Locale; booking: Dictionary["booking"] };

/** The dated retreats or workshops, each with its price, places left and a button to book. */
export default function EventList({ events, locale, booking }: Props) {
  return (
    <ul className="ledger">
      {events.map((event) => (
        <li key={event.slug} className="ledger-row" data-reveal>
          <h3 className="ledger-name">
            {t(event.region, locale)}
            {event.example && <span className="example-badge">{booking.example}</span>}
          </h3>
          <div>
            <p className="walk-route">
              <Rich text={t(event.text, locale)} />
            </p>
            <p className="walk-dates">{t(event.dates, locale)}</p>
            {features.booking && (
              <div className="event-book">
                <span className="event-price">{money(event.price, locale)}</span>
                <PlacesLeft slug={event.slug} labels={booking} />
                <a href={withBase(`/${locale}/book/${event.slug}/`)} className="btn btn--primary event-book-btn">
                  {event.mode === "apply" ? booking.apply : booking.book}
                </a>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
