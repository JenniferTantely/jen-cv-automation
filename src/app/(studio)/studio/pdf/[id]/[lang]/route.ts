import { resumeSchema } from "@/lib/resume/schema";
import { isLoopbackHost, studioEnabled } from "@/lib/studio/access";
import { printPage } from "@/lib/studio/print";
import { studio } from "@/lib/studio/server";

/** The PDF of a draft, or of the resume before it with "before=1"; "marks=1" highlights. */
export async function GET(request: Request, context: RouteContext<"/studio/pdf/[id]/[lang]">) {
  const host = request.headers.get("host");
  if (!studioEnabled(process.env) || !isLoopbackHost(host)) {
    return new Response(null, { status: 404 });
  }
  const { id, lang: value } = await context.params;
  const lang = resumeSchema.shape.lang.safeParse(value);
  if (!lang.success || !(await studio.preview(id, lang.data))) {
    return new Response(null, { status: 404 });
  }
  // Only the two known options are passed on to the page to print.
  const asked = new URL(request.url).searchParams;
  const query = new URLSearchParams(
    ["before", "marks"].filter((name) => asked.get(name) === "1").map((name) => [name, "1"]),
  );
  const { pdf, pages } = await printPage(`http://${host}/studio-sheet/${id}/${lang.data}?${query}`);
  return new Response(pdf, {
    headers: {
      "content-type": "application/pdf",
      "cache-control": "no-store",
      "x-pages": String(pages),
    },
  });
}
