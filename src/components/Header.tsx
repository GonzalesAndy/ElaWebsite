"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import Flag from "./Flag";
import MorphMenu from "./MorphMenu";
import { localeLabels, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { withBase } from "@/lib/basePath";
import { hasBookingsKey } from "@/lib/bookingsKey";

type Props = {
  nav: Dictionary["nav"];
  locale: Locale;
  /** True on the landing page, where the header floats over the hero video until you scroll. */
  overlay?: boolean;
  /** Replaces the "Start a conversation" button, e.g. on the journey page. */
  cta?: { label: string; href: string };
  /** Menu link to the booking page (only while booking is switched on). */
  bookLabel?: string;
};

export default function Header({ nav, locale, overlay = false, cta, bookLabel }: Props) {
  const [solid, setSolid] = useState(!overlay);
  // Elena's own devices (they remember her private bookings link) get a link to her bookings page
  const [bookings, setBookings] = useState(false);
  useEffect(() => setBookings(hasBookingsKey()), []);
  const pathname = usePathname();
  // The current page without its locale, so switching language keeps you on the same page
  const subpath = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "");
  const home = withBase(`/${locale}/`); // trailing slash: pages are exported as folder/index.html
  const book = cta ?? { label: nav.book, href: `${home}#contact` };

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setSolid(window.scrollY > window.innerHeight * 0.75);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  // The menu has two groups: Home (with its sections, only while on the home page), then the other pages
  const sections = [
    { href: `${home}#about`, label: nav.about },
    { href: `${home}#the-way`, label: nav.way },
    { href: `${home}#offers`, label: nav.offers },
    { href: `${home}#contact`, label: nav.contact },
  ];
  const pages = [
    { path: "/pilgrimage/", label: nav.pilgrimage },
    { path: "/masterclass/", label: nav.masterclass },
    { path: "/journey/", label: nav.journey },
    ...(bookLabel ? [{ path: "/book/", label: bookLabel }] : []),
  ];
  const isCurrent = (path: string) =>
    subpath === path || (path === "/book/" && subpath.startsWith("/book/")) ? "page" : undefined;

  return (
    <header className={`site-header ${solid ? "is-solid" : ""} ${overlay ? "" : "site-header--page"}`}>
      <div className="header-side">
        <MorphMenu
          align="start"
          label={nav.menu}
          closedWidth="6.75rem"
          openWidth="17.5rem"
          trigger={
            <>
              <span>{nav.menu}</span>
              <span className="morph-dots" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            </>
          }
        >
          {(close) => (
            <nav aria-label={nav.menu}>
              <ul className="morph-list">
                <li style={{ "--i": 0 } as React.CSSProperties}>
                  <a href={overlay ? "#top" : home} onClick={close} aria-current={overlay ? "page" : undefined}>
                    {nav.home}
                  </a>
                  {overlay && (
                    <ul className="morph-sub">
                      {sections.map((link, i) => (
                        <li key={link.href} style={{ "--i": i + 1 } as React.CSSProperties}>
                          <a href={link.href.slice(link.href.indexOf("#"))} onClick={close}>
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
                <li className="morph-sep" aria-hidden="true" />
                {pages.map((link, i) => (
                  <li key={link.path} style={{ "--i": sections.length + 1 + i } as React.CSSProperties}>
                    <a href={withBase(`/${locale}${link.path}`)} onClick={close} aria-current={isCurrent(link.path)}>
                      {link.label}
                    </a>
                  </li>
                ))}
                {bookings && (
                  <>
                    <li className="morph-sep" aria-hidden="true" />
                    <li style={{ "--i": sections.length + 1 + pages.length } as React.CSSProperties}>
                      <a href={withBase("/bookings/")} onClick={close}>
                        Bookings
                      </a>
                    </li>
                  </>
                )}
                <li className="show-sm" style={{ "--i": sections.length + 2 + pages.length } as React.CSSProperties}>
                  <a href={book.href} className="morph-accent" onClick={close}>
                    {book.label} <span aria-hidden="true">+</span>
                  </a>
                </li>
              </ul>
            </nav>
          )}
        </MorphMenu>
      </div>

      <a href={overlay ? "#top" : home} className="header-logo" aria-label="Aurea">
        <Logo />
      </a>

      <div className="header-side header-side--end">
        <MorphMenu
          align="end"
          label={`${nav.language}: ${localeLabels[locale]}`}
          closedWidth="2.75rem"
          openWidth="12.5rem"
          trigger={
            <>
              <span className="morph-label">{nav.language}</span>
              <span className="morph-flag">
                <Flag locale={locale} />
              </span>
            </>
          }
        >
          {() => (
            <ul className="morph-list">
              {locales.map((l, i) => (
                <li key={l} style={{ "--i": i } as React.CSSProperties}>
                  <a
                    href={withBase(`/${l}${subpath}`)}
                    hrefLang={l}
                    lang={l}
                    aria-current={l === locale ? "true" : undefined}
                  >
                    <Flag locale={l} />
                    {localeLabels[l]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </MorphMenu>
        <a href={book.href} className="pill pill--accent hide-sm">
          {book.label}
          <span aria-hidden="true">+</span>
        </a>
      </div>
    </header>
  );
}
