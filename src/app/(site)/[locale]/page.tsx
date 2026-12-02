import { notFound } from "next/navigation";
import { Hero } from "@/components/showcase/hero";
import { HowItWorks } from "@/components/showcase/how-it-works";
import { Nav } from "@/components/showcase/nav";
import { Why } from "@/components/showcase/why";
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
        <HowItWorks t={t.how} />
        <Why t={t.why} />
      </main>
    </>
  );
}
