import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import PageShell from "@/components/PageShell";
import PageHero from "@/components/PageHero";
import BalancePay from "@/components/booking/BalancePay";
import ContactInstead from "@/components/booking/ContactInstead";
import { paymentsOpen } from "@/lib/products";
import { features } from "@/lib/features";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { booking } = await getDictionary(locale);
  return { ...booking.balance.meta, robots: { index: false, follow: false } };
}

/** The rest of a booking paid with a deposit, from the personal link Elena sends (?b=<booking>&t=<signature>). */
export default async function BalancePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale) || !features.booking) notFound();
  const dict = await getDictionary(locale);
  const { booking } = dict;
  return (
    <PageShell dict={dict} locale={locale} path="/book/balance/" redesigned>
      <PageHero title={booking.balance.title} intro={paymentsOpen ? booking.balance.intro : undefined} />
      <section className="section booking-section" aria-label={booking.paymentTitle}>
        {paymentsOpen ? (
          <div className="container booking-grid">
            <Suspense>
              <BalancePay locale={locale} labels={booking} />
            </Suspense>
          </div>
        ) : (
          <div className="container">
            <ContactInstead locale={locale} labels={booking} title={booking.paymentTitle} about="retreats" />
          </div>
        )}
      </section>
    </PageShell>
  );
}
