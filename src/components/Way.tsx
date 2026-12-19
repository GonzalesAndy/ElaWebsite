"use client";

import { useState } from "react";
import Rich from "./Rich";
import Photo from "./Photo";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { withBase } from "@/lib/basePath";

/* The whole-screen photograph that opens the section and carries its heading. */
const moment = "/images/pilgrimage/6-spoleto.webp";

/* One photo per clearing (3:2). Use null for a soft placeholder. */
const photos: (string | null)[] = [
  "/images/programs/program-1.webp", // Space: hands, coffee & journal
  "/images/programs/program-2.webp", // Time: olive groves & hills
  "/images/programs/relationships.webp", // Relationships: three women talking over tea
  "/images/programs/program-3.webp", // Inner life: woman walking in the field
];

/**
 * The way: a whole-screen photograph with the heading, then the intro and the Four Clearings.
 * The photo beside the list follows the clearing the visitor hovers or taps. All text stays visible.
 */
export default function Way({ way, locale }: { way: Dictionary["way"]; locale: Locale }) {
  const [active, setActive] = useState(0);

  return (
    <section id="the-way" className="h-way" aria-labelledby="way-title">
      <div className="h-moment grade">
        <Photo src={moment} sizes="100vw" focus="50% 60%" />
        <div className="h-moment-text container">
          <h2 id="way-title" className="h-moment-title">
            <Rich text={way.title} />
          </h2>
        </div>
      </div>

      <div className="container h-way-body">
        <div className="h-way-intro">
          {way.intro.split("\n\n").map((paragraph, i) => (
            <p key={i}>
              <Rich text={paragraph} />
            </p>
          ))}
          <p>
            <a href={withBase(`/${locale}/masterclass/`)} className="h-link">
              {way.more}
            </a>
          </p>
        </div>

        <div className="h-clearings">
          <ol className="h-clearing-list">
            {way.items.map((item, i) => (
              <li
                key={item.name}
                className={`h-clearing ${i === active ? "is-active" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              >
                <h3 className="h-clearing-name">{item.name}</h3>
                <p className="h-clearing-question">{item.question}</p>
                <p className="h-clearing-line">{item.line}</p>
              </li>
            ))}
          </ol>

          <div className="h-clearing-photo grade" aria-hidden="true">
            {photos.map((src, i) => (
              <Photo
                key={i}
                src={src}
                sizes="(max-width: 960px) 100vw, 50vw"
                className={i === active ? "is-active" : ""}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
