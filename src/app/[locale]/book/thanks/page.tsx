import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import PageShell from "@/components/PageShell";
import ThanksMessage from "@/components/booking/ThanksMessage";
import { features } from "@/lib/features";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { booking } = await getDictionary(locale);
  return { ...booking.thanks.meta, robots: { index: false } };
}

/** Where visitors land after paying, applying or joining a waiting list (?type=paid|applied|waitlist|masterclass|balance). */
export default async function ThanksPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale) || !features.booking) notFound();
  const dict = await getDictionary(locale);
  return (
    <PageShell dict={dict} locale={locale} path="/book/thanks/" redesigned>
      <Suspense>
        <ThanksMessage thanks={dict.booking.thanks} locale={locale} />
      </Suspense>
    </PageShell>
  );
}
