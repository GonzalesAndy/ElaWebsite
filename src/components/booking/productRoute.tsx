import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import PageShell from "../PageShell";
import ProductPage from "./ProductPage";
import { features } from "@/lib/features";
import { products, type Product } from "@/lib/products";

/* Shared by the four product pages (src/app/[locale]/book/<product>/page.tsx). */

export async function productMetadata(locale: string, product: Product): Promise<Metadata> {
  if (!isLocale(locale)) return {};
  const { offers, booking } = await getDictionary(locale);
  const offer = offers.items[products.indexOf(product)];
  return {
    title: `${offer.name.replace("\n", " ")} · ${booking.meta.title}`,
    description: offer.line.split("\n\n")[0],
    robots: { index: false }, // a preview until booking goes live
  };
}

export async function renderProduct(locale: string, product: Product) {
  if (!isLocale(locale) || !features.booking) notFound();
  const dict = await getDictionary(locale);
  return (
    <PageShell dict={dict} locale={locale} path={`/book/${product}/`} redesigned>
      <ProductPage product={product} dict={dict} locale={locale} />
    </PageShell>
  );
}
