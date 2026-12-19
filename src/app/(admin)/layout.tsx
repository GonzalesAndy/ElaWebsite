import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Hanken_Grotesk } from "next/font/google";
import "./admin.css";

/*
 * Shell for Elena's private pages (/bookings/): the site's fonts and colours, without its header, menu or
 * footer. The bookings themselves only load with the key from her private link (BookingsBoard).
 */
const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--ff-cormorant",
  display: "swap",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--ff-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aurea",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#F8F7F3" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${hanken.variable}`}>
      <body className="adm">{children}</body>
    </html>
  );
}
