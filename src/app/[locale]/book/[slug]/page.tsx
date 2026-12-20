import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import PageShell from "@/components/PageShell";
import PageHero from "@/components/PageHero";
import Photo from "@/components/Photo";
import Rich from "@/components/Rich";
import BookingForm from "@/components/booking/BookingForm";
import PlacesLeft from "@/components/booking/PlacesLeft";
import { bookingTerms, events, findEvent, money, t } from "@/lib/events";
import { withBase } from "@/lib/basePath";
import { features } from "@/lib/features";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) => events.map((event) => ({ locale, slug: event.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const event = findEvent(slug);
  if (!isLocale(locale) || !event) return {};
  const { booking } = await getDictionary(locale);
  return {
    title: `${t(event.region, locale)} · ${t(event.dates, locale)} · ${booking.meta.title}`,
    description: booking.meta.description,
    robots: { index: false },
  };
}

/** One retreat or workshop: what it is, its price and places, and the booking form. */
export default async function BookPage({ params }: Props) {
  const { locale, slug } = await params;
  const event = findEvent(slug);
  if (!isLocale(locale) || !event || !features.booking) notFound();
  const dict = await getDictionary(locale);
  const { booking } = dict;
  const back =
    event.kind === "retreat"
      ? { href: `/${locale}/book/retreats/`, label: booking.back }
      : { href: `/${locale}/book/workshops/`, label: booking.backWorkshops };

  return (
    <PageShell dict={dict} locale={locale} path={`/book/${slug}/`} redesigned>
      <PageHero
        title={t(event.region, locale)}
        photo={event.image ? { src: event.image, focus: "50% 45%" } : undefined}
      />

      <section className="section booking-section" aria-label={booking.eyebrow}>
        <div className="container booking-grid">
          <aside className="booking-summary">
            {event.example && <span className="example-badge">{booking.example}</span>}
            <p className="walk-dates">{t(event.dates, locale)}</p>
            <p className="walk-route">
              <Rich text={t(event.text, locale)} />
            </p>
            {/* Where the deposit depends on the choice, the form shows both prices and the deposit for each */}
            {!event.options.some((option) => option.choices.some((choice) => choice.depositExtra)) && (
              <dl className="booking-facts">
                <div>
                  <dt>{booking.price}</dt>
                  <dd>{money(event.price, locale)}</dd>
                </div>
                {event.deposit > 0 && (
                  <div>
                    <dt>{booking.deposit}</dt>
                    <dd>{money(event.deposit, locale)}</dd>
                  </div>
                )}
              </dl>
            )}
            {event.included && (
              <ul className="booking-included">
                {t(event.included, locale)
                  .split("\n")
                  .filter((item) => item.trim())
                  .map((item) => (
                    <li key={item}>{item}</li>
                  ))}
              </ul>
            )}
            <PlacesLeft slug={event.slug} places={event.places} labels={booking} />
            <p>
              <a href={withBase(back.href)} className="booking-back">
                ← {back.label}
              </a>
            </p>
          </aside>
          <BookingForm event={event} locale={locale} labels={booking} terms={t(bookingTerms, locale)} />
        </div>
      </section>

      {event.gallery && event.gallery.length > 0 && (
        <section className="section booking-gallery-section" aria-label={t(event.region, locale)}>
          <div className="container booking-gallery">
            {event.gallery.map((photo, i) => (
              <figure key={photo.src} className={`booking-gallery-item${i === 0 ? " booking-gallery-item--large" : ""}`}>
                <Photo
                  src={photo.src}
                  focus={photo.focus}
                  sizes={i === 0 ? "(max-width: 560px) 100vw, 50vw" : "(max-width: 560px) 50vw, 25vw"}
                />
              </figure>
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}
