import { notFound } from "next/navigation";
import { Demo } from "@/components/showcase/demo";
import { Hero } from "@/components/showcase/hero";
import { HowItWorks } from "@/components/showcase/how-it-works";
import { Nav } from "@/components/showcase/nav";
import { Why } from "@/components/showcase/why";
import { loadSample } from "@/lib/resume/load";
import { getDictionary, isLocale } from "@/lib/showcase/i18n";

export default async function Home(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const sample = loadSample(locale);

  return (
    <>
      <Nav locale={locale} t={t.nav} />
      <main>
        <Hero t={t.hero} />
        <HowItWorks t={t.how} />
        <Why t={t.why} />
        <Demo t={t.demo} resume={sample.resume} source={sample.source} />
      </main>
    </>
  );
}
