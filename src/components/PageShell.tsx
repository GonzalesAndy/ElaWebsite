import Header from "./Header";
import Footer from "./Footer";
import RevealObserver from "./RevealObserver";
import ReviewLoader from "./review/ReviewLoader";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { features } from "@/lib/features";

type Props = {
  dict: Dictionary;
  locale: Locale;
  /** The page without its locale, e.g. "/" for home or "/journey/". */
  path: string;
  /** Landing page only: the header floats over the hero video. */
  overlayHeader?: boolean;
  /** Uses the redesign (paper ground, olive header); the landing page always does. */
  redesigned?: boolean;
  /** Replaces the header button (label and link). */
  headerCta?: { label: string; href: string };
  children: React.ReactNode;
};

/** Header, main content, footer and scroll reveals: shared by every page. */
export default function PageShell({ dict, locale, path, overlayHeader, redesigned, headerCta, children }: Props) {
  return (
    <>
      <a className="skip-link" href="#main">
        {dict.nav.skip}
      </a>
      <Header
        nav={dict.nav}
        locale={locale}
        overlay={overlayHeader}
        cta={headerCta}
        bookLabel={features.booking ? dict.booking.eyebrow : undefined}
      />
      <main id="main" className={[overlayHeader ? "home-main" : "page-main", overlayHeader || redesigned ? "a-main" : ""].join(" ").trim()}>
        {children}
      </main>
      <Footer footer={dict.footer} nav={dict.nav} locale={locale} path={path} />
      <RevealObserver />
      <ReviewLoader />
    </>
  );
}
