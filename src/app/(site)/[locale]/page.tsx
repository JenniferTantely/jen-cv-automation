import { notFound } from "next/navigation";
import { Hero } from "@/components/showcase/hero";
import { Nav } from "@/components/showcase/nav";
import { getDictionary, isLocale } from "@/lib/showcase/i18n";

export default async function Home(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <>
      <Nav locale={locale} t={t.nav} />
      <main>
        <Hero t={t.hero} />
      </main>
    </>
  );
}
