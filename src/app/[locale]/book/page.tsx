import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import PageShell from "@/components/PageShell";
import Rich from "@/components/Rich";
import ProductTiles from "@/components/booking/ProductTiles";
import { features } from "@/lib/features";
import { products } from "@/lib/products";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { booking } = await getDictionary(locale);
  return { title: booking.meta.title, description: booking.meta.description, robots: { index: false } };
}

/** The booking page: the four ways to work with Elena, side by side, each leading to what can be booked. */
export default async function BookIndexPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale) || !features.booking) notFound();
  const dict = await getDictionary(locale);
  const items = products.map((product, i) => ({ product, name: dict.offers.items[i].name }));

  return (
    <PageShell dict={dict} locale={locale} path="/book/" redesigned>
      <section className="b-index" aria-labelledby="book-title">
        <h1 id="book-title" className="h-h2 b-index-title">
          <Rich text={dict.offers.title} />
        </h1>
        <ProductTiles items={items} locale={locale} />
      </section>
    </PageShell>
  );
}
