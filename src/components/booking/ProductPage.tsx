import Rich from "../Rich";
import Photo from "../Photo";
import DateCards from "./DateCards";
import CalEmbed from "./CalEmbed";
import MasterclassCheckout from "./MasterclassCheckout";
import ContactInstead from "./ContactInstead";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { eventsOfKind } from "@/lib/events";
import { withBase } from "@/lib/basePath";
import { contactHref } from "@/lib/contact";
import { masterclassOpen, paymentsOpen, productPhotos, products, sessionsOpen, type Product } from "@/lib/products";
import shop from "@/content/shop.json";

type Props = { product: Product; dict: Dictionary; locale: Locale };

/**
 * One of the four ways to work with Elena: a big photo with its name, straight away what can be booked,
 * and the details in text at the end. All texts are Elena's, from the dictionaries.
 */
export default function ProductPage({ product, dict, locale }: Props) {
  const index = products.indexOf(product);
  const offer = dict.offers.items[index];
  const photos = productPhotos[product];

  return (
    <>
      <section className="b-hero grade" aria-labelledby="product-title">
        <Photo src={photos.cover.src} focus={photos.cover.focus} priority sizes="100vw" />
        <h1 id="product-title" className="b-hero-title">
          <Rich text={offer.name.replace("\n", " ")} />
        </h1>
      </section>

      <Buy product={product} dict={dict} locale={locale} />

      <Details product={product} dict={dict} locale={locale} />

      {/* Back to the list of the four ways (the booking page) */}
      <p className="container b-back">
        <a href={withBase(`/${locale}/book/`)} className="h-link">
          <span aria-hidden="true">← </span>
          <Rich text={dict.offers.title} plain />
        </a>
      </p>
    </>
  );
}

/** What can be booked: the session calendar, the masterclass checkout, or the dates. */
function Buy({ product, dict, locale }: Props) {
  const { booking } = dict;

  if (product === "sessions") {
    const sessions = dict.journeyPage.sessions;
    return (
      <section className="container b-buy b-buy--split" aria-labelledby="buy-title">
        <div className="b-buy-text">
          <h2 id="buy-title" className="h-h2">
            <Rich text={sessions.title} />
          </h2>
          <p className="h-lead">{sessions.intro}</p>
          <figure className="b-portrait grade" role="img" aria-label="Portrait of Elena Repka">
            <Photo src="/images/portrait.jpg" focus="50% 30%" sizes="(max-width: 560px) 100vw, 30vw" />
          </figure>
        </div>
        {sessionsOpen ? (
          <div className="b-cal">
            <CalEmbed calLink={shop.calLink} placeholder={sessions.placeholder} />
          </div>
        ) : (
          <NothingYet product={product} dict={dict} locale={locale} />
        )}
      </section>
    );
  }

  if (product === "masterclass") {
    const page = dict.masterclassPage;
    const { sending, error, demoTitle, demoNote, demoPay } = booking;
    return (
      <section className="container b-buy b-buy--split" aria-labelledby="buy-title">
        <div className="b-buy-text">
          <h2 id="buy-title" className="h-h2">
            <Rich text={page.title} />
          </h2>
          <p className="h-lead">{page.intro}</p>
        </div>
        <div className="b-ticket">
          <ul className="b-facts">
            {page.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
          {masterclassOpen && !paymentsOpen ? (
            <ContactInstead locale={locale} labels={booking} about={product} />
          ) : masterclassOpen ? (
            <MasterclassCheckout
              locale={locale}
              label={page.cta.button}
              labels={{ ...page.checkout, sending, error, demoTitle, demoNote, demoPay }}
              buttonClassName="btn btn--olive"
            />
          ) : (
            <NothingYet product={product} dict={dict} locale={locale} />
          )}
          <a href={withBase(`/${locale}/masterclass/`)} className="h-link">
            {dict.offers.items[1].link}
          </a>
        </div>
      </section>
    );
  }

  const kind = product === "workshops" ? "workshop" : "retreat";
  const events = eventsOfKind(kind);
  const walks = dict.pilgrimagePage.walks;
  return (
    <section className="container b-buy" aria-labelledby="buy-title">
      <div className="b-buy-text">
        <h2 id="buy-title" className="h-h2">
          {kind === "workshop" ? dict.journeyPage.upcomingWorkshops : <Rich text={walks.title} />}
        </h2>
        {kind === "retreat" && <p className="h-lead">{walks.intro}</p>}
      </div>
      {events.length > 0 ? (
        <DateCards events={events} locale={locale} booking={booking} />
      ) : (
        <NothingYet product={product} dict={dict} locale={locale} />
      )}
    </section>
  );
}

/** In place of the calendar, checkout or dates while nothing is open for booking: a way to write to Elena instead. */
function NothingYet({ product, dict, locale }: Props) {
  return (
    <div className="b-none">
      <p>{dict.booking.nothingYet}</p>
      <a href={contactHref(locale, product)} className="h-link">
        {dict.nav.book}
      </a>
    </div>
  );
}

/** The details, in text, at the end of the page. */
function Details({ product, dict, locale }: Props) {
  const offer = dict.offers.items[products.indexOf(product)];
  const groups = dict.journeyPage.offerings.groups;
  const offerParagraphs = offer.line.split("\n\n");

  let title: string;
  let body: React.ReactNode;

  if (product === "sessions") {
    title = groups[0].name;
    body = (
      <>
        {offerParagraphs.map((p, i) => (
          <p key={i} className={i === 0 ? "h-lead" : undefined}>
            <Rich text={p} />
          </p>
        ))}
        <ul className="b-detail-items">
          {(groups[0].items ?? []).map((item) => (
            <li key={item.name}>
              <h3 className="h-h3">{item.name}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </>
    );
  } else if (product === "masterclass") {
    const receive = dict.masterclassPage.receive;
    title = receive.title;
    body = (
      <>
        <p className="h-lead">
          <Rich text={groups[1].text ?? ""} />
        </p>
        <ul className="b-list">
          {receive.items.map((item, i) =>
            typeof item === "string" ? (
              <li key={i}>{item}</li>
            ) : (
              <li key={i}>
                {item.text}
                <ul className="b-list b-list--inner">
                  {item.items.map((sub) => (
                    <li key={sub}>{sub}</li>
                  ))}
                </ul>
              </li>
            ),
          )}
        </ul>
        <p>
          <a href={withBase(`/${locale}/masterclass/`)} className="h-link">
            {offer.link}
          </a>
        </p>
      </>
    );
  } else if (product === "workshops") {
    title = groups[2].name;
    body = (
      <>
        <p className="h-lead">
          <Rich text={groups[2].text ?? ""} />
        </p>
        {offerParagraphs.map((p, i) => (
          <p key={i}>
            <Rich text={p} />
          </p>
        ))}
      </>
    );
  } else {
    const page = dict.pilgrimagePage;
    title = page.retreat.title;
    body = (
      <>
        {page.retreat.paragraphs.map((p, i) => (
          <p key={i} className={i === 0 ? "h-lead" : undefined}>
            {p}
          </p>
        ))}
        <h3 className="h-h3">{page.retreat.listTitle}</h3>
        <ul className="b-list">
          {page.retreat.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h3 className="h-h3">{page.includedTitle}</h3>
        <ul className="b-list">
          {page.included.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h3 className="h-h3">{page.takeTitle}</h3>
        <ul className="b-list">
          {page.take.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{page.retreat.closing}</p>
        <p>
          <a href={withBase(`/${locale}/pilgrimage/`)} className="h-link">
            {dict.nav.pilgrimage}
          </a>
        </p>
      </>
    );
  }

  return (
    <section className="container b-details" aria-labelledby="details-title">
      <h2 id="details-title" className="h-h2">
        <Rich text={title} />
      </h2>
      <div className="b-details-body">{body}</div>
    </section>
  );
}
