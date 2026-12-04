import { notFound } from "next/navigation";
import { Studio } from "@/components/studio/studio";
import { studioEnabled } from "@/lib/studio/access";
import { applyAction, proposeAction } from "./actions";

export default function StudioPage() {
  if (!studioEnabled(process.env)) notFound();
  return <Studio propose={proposeAction} apply={applyAction} />;
}
