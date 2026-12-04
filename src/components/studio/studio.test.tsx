import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage, View } from "@/lib/studio/conversation";
import { Studio, type StudioActions } from "./studio";

const change = {
  kind: "set" as const,
  path: ["summary"],
  before: "Ancien résumé",
  after: "Nouveau résumé",
};
const proposal: ChatMessage = {
  from: "assistant",
  kind: "proposal",
  changes: { fr: [change], en: [change] },
  corrections: [],
};

const view = (messages: ChatMessage[], extra: Partial<View> = {}): View => ({
  id: "chat-1",
  title: "Plus court.",
  messages,
  revision: 1,
  pending: true,
  canUndo: true,
  editable: [{ path: "summary", fr: "Nouveau", en: "New" }],
  ...extra,
});
const drafted = view([{ from: "owner", text: "Plus court." }, proposal]);

function actions(overrides: Partial<StudioActions> = {}) {
  return {
    send: vi.fn(async () => drafted),
    apply: vi.fn(async () =>
      view([...drafted.messages, { from: "assistant", kind: "applied" }], {
        pending: false,
        canUndo: false,
      }),
    ),
    undo: vi.fn(async () => drafted),
    drop: vi.fn(async () => drafted),
    edit: vi.fn(async () => view([{ from: "assistant", kind: "edited" }], { revision: 2 })),
    open: vi.fn(async () => drafted),
    remove: vi.fn(async () => {}),
    list: vi.fn(async () => [{ id: "chat-1", title: "Ancienne demande", updatedAt: "2026-12-04" }]),
    ...overrides,
  };
}

const fetched = vi.fn(async () => new Response("%PDF", { headers: { "x-pages": "1" } }));
const asked = (address: string) =>
  waitFor(() => expect(fetched).toHaveBeenLastCalledWith(address, expect.anything()));

beforeEach(() => {
  vi.stubGlobal("fetch", fetched);
  URL.createObjectURL = () => "blob:preview";
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  fetched.mockClear();
});

function say(message: string) {
  fireEvent.change(screen.getByLabelText("Votre message"), { target: { value: message } });
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));
}

describe("Studio", () => {
  it("prints nothing before there is a proposal", () => {
    render(<Studio actions={actions()} />);
    expect(screen.getByText("Votre CV apparaîtra ici")).toBeInTheDocument();
    expect(fetched).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Appliquer au CV" })).toBeNull();
  });

  it("answers a question under it, and prints only once nothing is left to answer", async () => {
    const question = view(
      [
        { from: "owner", text: "J'ai fini." },
        { from: "assistant", kind: "question", text: "Quand ?", corrections: [] },
      ],
      { pending: false, canUndo: false },
    );
    const send = vi.fn(async () => drafted).mockResolvedValueOnce(question);
    render(<Studio actions={actions({ send })} />);
    say("J'ai fini.");

    const answer = await screen.findByLabelText("Votre réponse : Quand ?");
    expect(screen.queryByLabelText("Votre message")).toBeNull();
    expect(screen.getByText("Encore une précision")).toBeInTheDocument();
    expect(fetched).not.toHaveBeenCalled();

    fireEvent.change(answer, { target: { value: "En août." } });
    fireEvent.click(screen.getByRole("button", { name: "Répondre" }));

    await asked("/studio/pdf/chat-1/fr?v=1&marks=1");
    expect(send).toHaveBeenLastCalledWith("chat-1", "En août.", "fr");
    expect(screen.getByLabelText("Votre message")).toBeInTheDocument();
    expect(screen.queryByLabelText("Votre réponse : Quand ?")).toBeNull();
  });

  it("keeps the thread, adjusts the same draft and applies it only on demand", async () => {
    const studio = actions();
    render(<Studio actions={studio} />);
    say("Plus court.");
    expect(await screen.findByText("Nouveau résumé")).toBeInTheDocument();
    expect(studio.send).toHaveBeenLastCalledWith(null, "Plus court.", "fr");
    expect(screen.getByLabelText("Votre message")).toHaveValue("");

    say("Enlève la formation.");
    await waitFor(() =>
      expect(studio.send).toHaveBeenLastCalledWith("chat-1", "Enlève la formation.", "fr"),
    );
    expect(studio.apply).not.toHaveBeenCalled();

    fireEvent.click(await screen.findByRole("button", { name: "Appliquer au CV" }));
    expect(await screen.findByText(/fichiers YAML/)).toBeInTheDocument();
    expect(screen.getByText("CV mis à jour")).toBeInTheDocument();
    expect(screen.queryByTitle("Aperçu")).toBeNull();
  });

  it("warns about a date that is still to come", async () => {
    const late = view([{ ...proposal, future: { fr: ["10 déc. 2026"], en: ["Dec. 10, 2026"] } }]);
    render(<Studio actions={actions({ send: async () => late })} />);
    say("Plus court.");
    expect(await screen.findByRole("alert")).toHaveTextContent("Date à venir : 10 déc. 2026");
  });

  it("fills the missing details at once, or drops the request", async () => {
    const question = view(
      [
        {
          from: "assistant",
          kind: "question",
          text: "Il me manque le titre.",
          fields: [
            { label: "Organisme", value: "IBM" },
            { label: "Titre", example: "Formation Cloud" },
          ],
          corrections: [],
        },
      ],
      { pending: false, canUndo: false },
    );
    const send = vi.fn(async () => question);
    const drop = vi.fn(async () =>
      view([{ from: "assistant", kind: "dropped" }], { pending: false, canUndo: false }),
    );
    render(<Studio actions={actions({ send, drop })} />);
    say("Une formation IBM.");

    const title = await screen.findByLabelText("Titre");
    expect(screen.getByLabelText("Organisme")).toHaveValue("IBM");
    expect(title).toHaveAttribute("placeholder", "ex. Formation Cloud");
    fireEvent.change(title, { target: { value: "Gestion client" } });
    fireEvent.click(screen.getByRole("button", { name: "Répondre" }));
    await waitFor(() =>
      expect(send).toHaveBeenLastCalledWith(
        "chat-1",
        "Organisme : IBM\nTitre : Gestion client",
        "fr",
        [
          { label: "Organisme", value: "IBM" },
          { label: "Titre", value: "Gestion client" },
        ],
      ),
    );

    const abandon = await screen.findByRole("button", { name: "Abandonner" });
    await waitFor(() => expect(screen.queryByText("Métamorphose en cours…")).toBeNull());
    fireEvent.click(abandon);
    expect(await screen.findByLabelText("Votre message")).toBeInTheDocument();
    expect(drop).toHaveBeenCalledWith("chat-1");
  });

  it("sends with Enter, and keeps a new line for Shift and Enter", async () => {
    const studio = actions();
    render(<Studio actions={studio} />);
    const box = screen.getByLabelText("Votre message");
    fireEvent.change(box, { target: { value: "Plus court." } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(studio.send).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(studio.send).toHaveBeenCalledOnce());
  });

  it("switches the PDF between before, after and highlights", async () => {
    render(<Studio actions={actions()} />);
    say("Plus court.");
    await asked("/studio/pdf/chat-1/fr?v=1&marks=1");

    fireEvent.click(screen.getByRole("button", { name: "Avant" }));
    await asked("/studio/pdf/chat-1/fr?v=1&before=1&marks=1");

    fireEvent.click(screen.getByRole("button", { name: "Surligner les changements" }));
    await asked("/studio/pdf/chat-1/fr?v=1&before=1");
  });

  it("offers to shorten a resume that takes two pages", async () => {
    fetched.mockImplementationOnce(
      async () => new Response("%PDF", { headers: { "x-pages": "2" } }),
    );
    render(<Studio actions={actions()} />);
    say("Plus court.");
    fireEvent.click(await screen.findByRole("button", { name: "Demander de raccourcir" }));
    expect(screen.getByLabelText("Votre message")).toHaveValue("Pour tenir sur une page, enlève ");
  });

  it("opens a past conversation", async () => {
    const studio = actions();
    render(<Studio actions={studio} />);
    fireEvent.click(screen.getByRole("button", { name: "Historique" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Ancienne demande/ }));
    expect(await screen.findByText("Nouveau résumé")).toBeInTheDocument();
    expect(studio.open).toHaveBeenCalledWith("chat-1");
  });

  it("deletes a past conversation only after a second click", async () => {
    const studio = actions();
    render(<Studio actions={studio} />);
    fireEvent.click(screen.getByRole("button", { name: "Historique" }));
    fireEvent.click(await screen.findByRole("button", { name: "Supprimer : Ancienne demande" }));
    expect(studio.remove).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Supprimer pour de bon" }));
    expect(await screen.findByText("Aucune conversation pour l'instant.")).toBeInTheDocument();
    expect(studio.remove).toHaveBeenCalledWith("chat-1");
  });

  it("rewrites the draft by hand, and says why when it is refused", async () => {
    const edit = vi
      .fn<StudioActions["edit"]>()
      .mockResolvedValueOnce({ problem: "French and English would no longer tell the same facts" })
      .mockResolvedValue(view([{ from: "assistant", kind: "edited" }], { revision: 2 }));
    render(<Studio actions={actions({ edit })} />);
    say("Plus court.");

    fireEvent.click(await screen.findByRole("button", { name: "Modifier à la main" }));
    fireEvent.change(screen.getByLabelText("Profil (fr)"), { target: { value: "Bref" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("ne raconteraient plus");

    await waitFor(() => expect(screen.getByRole("button", { name: "Enregistrer" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(await screen.findByText("Brouillon modifié à la main.")).toBeInTheDocument();
    expect(edit).toHaveBeenLastCalledWith("chat-1", [{ path: "summary", fr: "Bref", en: "New" }]);
    await asked("/studio/pdf/chat-1/fr?v=2&marks=1");
  });

  it("flies the butterfly only while the model thinks", async () => {
    let answer = (_: View) => {};
    const { container } = render(
      <Studio actions={actions({ send: () => new Promise((resolve) => (answer = resolve)) })} />,
    );
    const flying = () => container.querySelector(".butterfly-wings");
    expect(flying()).toBeNull();

    say("Plus court.");
    await waitFor(() => expect(flying()).not.toBeNull());
    answer(drafted);
    await waitFor(() => expect(flying()).toBeNull());
  });

  it("offers the corrected sentence", async () => {
    const corrections = [{ from: "fini", to: "terminé" }];
    const reply = view(
      [
        { from: "owner", text: "J'ai fini." },
        { ...proposal, corrections },
      ],
      { pending: false, canUndo: false },
    );
    render(<Studio actions={actions({ send: async () => reply })} />);
    say("J'ai fini.");

    fireEvent.click(await screen.findByRole("button", { name: "Reprendre la phrase corrigée" }));
    expect(screen.getByLabelText("Votre message")).toHaveValue("J'ai terminé.");
  });

  it("shows the mistakes of the last answer only, and explains a refusal in French", async () => {
    const corrections = [{ from: "fini", to: "terminé" }];
    const reply = view(
      [
        { from: "owner", text: "J'ai fini." },
        { ...proposal, corrections },
        {
          from: "assistant",
          kind: "rejected",
          problems: ["Not in your sentence or resume, languages (en): Italian"],
        },
      ],
      { pending: false, canUndo: false },
    );
    render(<Studio actions={actions({ send: async () => reply })} />);
    say("J'ai fini.");

    expect(await screen.findByText(/champ languages \(anglais\) : Italian/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reprendre la phrase corrigée" })).toBeNull();
  });

  it("gives the message back when the request fails", async () => {
    render(<Studio actions={actions({ send: async () => Promise.reject(new Error("down")) })} />);
    say("Plus court.");
    expect(await screen.findByRole("alert")).toHaveTextContent("La demande a échoué.");
    expect(screen.getByLabelText("Votre message")).toHaveValue("Plus court.");
  });
});
