import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/getDictionary";
import { pageMetadata } from "@/lib/seo";
import PageShell from "@/components/PageShell";
import PageHero from "@/components/PageHero";
import PageCta from "@/components/PageCta";
import Divider from "@/components/Divider";
import Rich from "@/components/Rich";
import Photo from "@/components/Photo";
import MasterclassCheckout from "@/components/booking/MasterclassCheckout";
import { masterclassOpen, paymentsOpen } from "@/lib/products";

type Props = { params: Promise<{ locale: string }> };

/* One photo per Clearing (Space, Time, Relationships, Inner life), the same as on the home page. */
const clearingPhotos = [
  "/images/programs/program-1.webp",
  "/images/programs/program-2.webp",
  "/images/programs/relationships.webp",
  "/images/programs/program-3.webp",
];

/** The "Join" button opens the payment; without it, the button at the end leads to the contact form. */
const checkout = masterclassOpen && paymentsOpen;

/** The booking texts the masterclass checkout shares with retreat bookings. */
const pick = ({ sending, error, demoTitle, demoNote, demoPay }: Dictionary["booking"]) => ({
  sending,
  error,
  demoTitle,
  demoNote,
  demoPay,
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { masterclassPage } = await getDictionary(locale);
  return pageMetadata(locale, "/masterclass/", masterclassPage.meta);
}

/** Four Clearings: the 4-week masterclass. The clearings' names and questions come from the home page. */
export default async function MasterclassPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = await getDictionary(locale);
  const page = dict.masterclassPage;

  return (
    <PageShell dict={dict} locale={locale} path="/masterclass/" redesigned>
      <PageHero title={page.title} intro={page.intro} photo={{ src: "/images/stock/masterclass-journal.webp", focus: "55% 45%" }} />

      {[page.why, page.how].map((block, b) => (
        <section key={b} className="section" aria-labelledby={`mc-text-${b}`}>
          <div className="container split-text">
            <h2 id={`mc-text-${b}`} className="h2" data-reveal>
              <Rich text={block.title} />
            </h2>
            <div className="split-text-body">
              {block.paragraphs.map((paragraph, i) => (
                <p key={i} className={b === 0 && i === 0 ? "lead" : undefined} data-reveal>
                  <Rich text={paragraph} />
                </p>
              ))}
            </div>
          </div>
        </section>
      ))}

      <Divider />

      <section className="section" aria-labelledby="clearings-title">
        <div className="container">
          <h2 id="clearings-title" className="h2 offerings-title" data-reveal>
            <Rich text={page.clearings.title} />
          </h2>
          <ul className="offer-list mc-clearings">
            {dict.way.items.map((item, i) => {
              const clearing = page.clearings.items[i];
              return (
                <li key={item.name} className="offer" data-reveal style={{ "--i": i } as React.CSSProperties}>
                  <div className="mc-clearing-photo grade" aria-hidden="true">
                    <Photo src={clearingPhotos[i]} sizes="(max-width: 560px) 100vw, (max-width: 760px) 50vw, 25vw" />
                  </div>
                  <h3 className="offer-name">
                    {i + 1}. {item.name}
                  </h3>
                  <p className="journey-question">{clearing.question ?? item.question}</p>
                  {clearing.prompts ? (
                    <ul className="plain-list plain-list--yes clearing-prompts">
                      {clearing.prompts.map((prompt) => (
                        <li key={prompt}>{prompt}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="clearing-prompts">{clearing.text}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="receive-title">
        <div className="container split-text">
          <div data-reveal>
            <h2 id="receive-title" className="h2">
              <Rich text={page.receive.title} />
            </h2>
            <ul className="mc-facts">
              {page.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
            {checkout && (
              <MasterclassCheckout locale={locale} label={page.cta.button} labels={{ ...page.checkout, ...pick(dict.booking) }} />
            )}
          </div>
          <ul className="plain-list plain-list--yes mc-receive" data-reveal>
            {page.receive.items.map((item) =>
              typeof item === "string" ? (
                <li key={item}>{item}</li>
              ) : (
                <li key={item.text}>
                  {item.text}
                  <ul className="mc-outcomes">
                    {item.items.map((outcome) => (
                      <li key={outcome}>{outcome}</li>
                    ))}
                  </ul>
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      <Divider />

      {/* A short personal essay leading into the invitation */}
      <section className="section mc-essay">
        <div className="container mc-essay-inner">
          {page.cta.essay.map((paragraph, i) => (
            <p key={i} data-reveal>
              <Rich text={paragraph} />
            </p>
          ))}
          {checkout && (
            <div className="mc-essay-join" data-reveal>
              <MasterclassCheckout locale={locale} label={page.cta.button} labels={{ ...page.checkout, ...pick(dict.booking) }} />
            </div>
          )}
        </div>
      </section>

      {/* Without online checkout, the "Join" button leads to the contact form */}
      <PageCta cta={dict.pageCta} locale={locale} button={checkout ? undefined : page.cta.button} about="masterclass" />
    </PageShell>
  );
}
