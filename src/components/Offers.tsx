import Rich from "./Rich";
import Photo from "./Photo";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { withBase } from "@/lib/basePath";

/* One photo per offer, in the order of offers.items (stock from Pixabay, see src/content/image-sources.md). */
const photos: { src: string; focus?: string }[] = [
  { src: "/images/stock/sessions-lake-bench.webp", focus: "45% 50%" }, // Individual sessions: two women talking on a bench by a lake
  { src: "/images/stock/masterclass-journal.webp", focus: "55% 50%" }, // Four Clearings masterclass: writing in a journal with coffee
  { src: "/images/workshops-yoga-terrace.webp", focus: "45% 55%" }, // Workshops & group sessions: yoga class on a terrace (photo from Elena)
  { src: "/images/stock/retreats-umbria-road.webp", focus: "50% 60%" }, // Retreats & walks: old stone street above the Umbrian valley, Assisi
];

/** The ways to work with Elena, each with a photo and leading to its details. */
export default function Offers({ offers, locale }: { offers: Dictionary["offers"]; locale: Locale }) {
  return (
    <section id="offers" className="h-offers" aria-labelledby="offers-title">
      <div className="container">
        <h2 id="offers-title" className="h-h2 h-offers-title">
          <Rich text={offers.title} />
        </h2>

        <ul className="h-offer-list">
          {offers.items.map((offer, i) => (
            <li key={offer.name} className="h-offer">
              <div className="h-offer-photo grade">
                <Photo src={photos[i]?.src} focus={photos[i]?.focus} sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 25vw" />
              </div>
              <h3 className="h-offer-name">
                <Rich text={offer.name} />
              </h3>
              {/* Always two paragraphs, each in its own row, so the second ones line up across the columns */}
              {offer.line.split("\n\n").map((paragraph, p) => (
                <p key={p} className="h-offer-line">
                  <Rich text={paragraph} />
                </p>
              ))}
              <a href={offer.href.startsWith("#") ? offer.href : withBase(`/${locale}${offer.href}`)} className="h-link">
                {offer.link}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
