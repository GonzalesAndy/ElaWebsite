import { productMetadata, renderProduct } from "@/components/booking/productRoute";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return productMetadata((await params).locale, "sessions");
}

export default async function Page({ params }: Props) {
  return renderProduct((await params).locale, "sessions");
}
