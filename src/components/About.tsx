import Rich from "./Rich";
import Photo from "./Photo";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { withBase } from "@/lib/basePath";

/* The photo beside the text: the room in Spoleto. */
const photo = "/images/spoleto-room.webp";

/** Ecology of Clarity: what Ela offers, with the photo beside it. The story behind it is on the journey page. */
export default function About({ about, locale }: { about: Dictionary["about"]; locale: Locale }) {
  return (
    <section id="about" className="h-about" aria-labelledby="about-title">
      <div className="container h-about-grid">
        <figure className="h-about-photo grade">
          <Photo src={photo} sizes="(max-width: 960px) 100vw, 42vw" />
        </figure>

        <div className="h-about-text">
          <h2 id="about-title" className="h-h2">
            <Rich text={about.title} />
          </h2>
          <p className="h-lead">{about.p1}</p>
          <div className="h-panel">
            <h3 className="h-h3">
              <Rich text={about.bubbleTitle} />
            </h3>
            {about.bubble.map((line) => (
              <p key={line}>
                <Rich text={line} />
              </p>
            ))}
          </div>
        </div>

        <p className="h-about-more">
          <a href={withBase(`/${locale}/journey/`)} className="h-link">
            {about.more}
          </a>
        </p>
      </div>
    </section>
  );
}
