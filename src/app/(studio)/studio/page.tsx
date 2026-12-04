import { notFound } from "next/navigation";
import { Studio } from "@/components/studio/studio";
import { studioEnabled } from "@/lib/studio/access";
import { applyAction, dropAction, listAction, openAction, sendAction, undoAction } from "./actions";

const actions = {
  send: sendAction,
  apply: applyAction,
  undo: undoAction,
  drop: dropAction,
  open: openAction,
  list: listAction,
};

export default function StudioPage() {
  if (!studioEnabled(process.env)) notFound();
  return <Studio actions={actions} />;
}
