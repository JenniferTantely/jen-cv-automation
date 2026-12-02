import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sometype_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getDictionary, isLocale, locales } from "@/lib/showcase/i18n";
import { AUTHOR_NAME, PORTFOLIO_URL } from "@/lib/showcase/site";
import "../showcase.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const sometype = Sometype_Mono({ variable: "--font-sometype", subsets: ["latin"] });

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata(props: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await props.params;
  if (!isLocale(locale)) return {};
  const { meta } = getDictionary(locale);
  return {
    title: meta.title,
    description: meta.description,
    authors: [{ name: AUTHOR_NAME, url: PORTFOLIO_URL }],
    creator: AUTHOR_NAME,
    alternates: { languages: { en: "/en", fr: "/fr" } },
  };
}

export default async function SiteLayout(props: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();

  return (
    <html lang={locale} className={`${jakarta.variable} ${sometype.variable} antialiased`}>
      <body>{props.children}</body>
    </html>
  );
}
