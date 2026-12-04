import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sometype_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "../(site)/showcase.css";
import "./studio.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const sometype = Sometype_Mono({ variable: "--font-sometype", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Metamorphosis studio",
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${jakarta.variable} ${sometype.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
