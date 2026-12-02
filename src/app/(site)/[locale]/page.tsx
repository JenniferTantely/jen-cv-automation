import { notFound } from "next/navigation";
import { Nav } from "@/components/showcase/nav";
import { getDictionary, isLocale } from "@/lib/showcase/i18n";

export default async function Home(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <>
      <Nav locale={locale} t={t.nav} />
      <main className="mx-auto max-w-5xl px-6 pt-40">
        <h1 className="text-5xl font-light tracking-tight">
          {t.hero.titleLead} {t.hero.titleAccent}
        </h1>
        <p className="mt-6 max-w-xl text-muted">{t.hero.subtitle}</p>
      </main>
    </>
  );
}
