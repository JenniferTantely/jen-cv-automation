import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Resume } from "@/components/resume/resume";
import { resumeSchema } from "@/lib/resume/schema";
import { isLoopbackHost, studioEnabled } from "@/lib/studio/access";
import { studio } from "@/lib/studio/server";

type Props = PageProps<"/studio-sheet/[id]/[lang]">;

// The resume of a conversation, only meant to be printed by the studio.
async function Sheet({ params, searchParams }: Props) {
  if (!studioEnabled(process.env) || !isLoopbackHost((await headers()).get("host"))) notFound();
  const { id, lang: value } = await params;
  const lang = resumeSchema.shape.lang.safeParse(value);
  const query = await searchParams;
  const side = query.before === "1" ? "before" : "after";
  const preview = lang.success ? await studio.preview(id, lang.data, side) : null;
  if (!preview) notFound();
  const marked = query.marks === "1";
  return <Resume resume={preview.resume} marks={marked ? new Set(preview.marks) : undefined} />;
}

export default function StudioSheetPage(props: Props) {
  return (
    <Suspense>
      <Sheet {...props} />
    </Suspense>
  );
}
