import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OverflowWarning } from "@/components/resume/overflow-warning";
import { Resume } from "@/components/resume/resume";
import { loadResume } from "@/lib/resume/load";
import { resumeSchema } from "@/lib/resume/schema";

const languages = resumeSchema.shape.lang.options;

export function generateStaticParams() {
  return languages.map((lang) => ({ lang }));
}

function parseLang(value: string) {
  const parsed = resumeSchema.shape.lang.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function generateMetadata(props: PageProps<"/resume/[lang]">): Promise<Metadata> {
  const lang = parseLang((await props.params).lang);
  if (!lang) return {};
  const { basics } = loadResume(lang);
  // The page holds personal contact details: keep it out of search engines.
  return { title: `${basics.name} - ${basics.role}`, robots: { index: false, follow: false } };
}

export default async function ResumePage(props: PageProps<"/resume/[lang]">) {
  const lang = parseLang((await props.params).lang);
  if (!lang) notFound();
  // The public showcase site sets SHOWCASE=1: the real resumes are only for building the PDFs.
  if (process.env.SHOWCASE === "1") notFound();

  return (
    <div className="flex flex-1 justify-center bg-neutral-300 py-8 print:bg-white print:py-0">
      <OverflowWarning />
      <div className="shadow-lg print:shadow-none">
        <Resume resume={loadResume(lang)} />
      </div>
    </div>
  );
}
