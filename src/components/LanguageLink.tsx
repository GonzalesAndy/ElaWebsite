"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import { withBase } from "@/lib/basePath";

type Props = {
  to: Locale;
  current: boolean;
  /** The page without its locale, e.g. "/journey/". */
  path: string;
  children: React.ReactNode;
};

/**
 * Link to this page in another language. It keeps what follows "?" in the address: a personal payment link
 * (/book/balance/?b=…&t=…) only works with it.
 */
export default function LanguageLink({ to, current, path, children }: Props) {
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(window.location.search), []);
  return (
    <a href={withBase(`/${to}${path}`) + query} hrefLang={to} lang={to} aria-current={current ? "true" : undefined}>
      {children}
    </a>
  );
}
