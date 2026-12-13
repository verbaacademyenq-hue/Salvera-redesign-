import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Playfair_Display, Source_Sans_3 } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Source_Sans_3({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "SALVERA Academy | Online English & French Language Academy", template: "%s | SALVERA Academy" },
  description: "Online English and French courses from Pre-A1 to B2, with focused preparation for DELF, DALF, TCF, TEF, IELTS and TOEFL.",
};
export const viewport: Viewport = { themeColor: "#0F1B45", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="flex min-h-screen flex-col"><Header /><div className="flex-1">{children}</div><Footer /></body>
    </html>
  );
}
