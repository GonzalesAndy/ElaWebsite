/** Every language the site has a dictionary for. */
export const allLocales = ["en", "de", "sk", "it"] as const;
export type Locale = (typeof allLocales)[number];

/** The languages that are built and offered. */
export const locales: readonly Locale[] = allLocales;
export const defaultLocale: Locale = "en";

export const localeLabels: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  sk: "Slovenčina",
  it: "Italiano",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
