import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProposeResult } from "@/app/(studio)/studio/actions";
import { loadSample } from "@/lib/resume/load";
import { Studio } from "./studio";

const resumes = { fr: loadSample("fr").resume, en: loadSample("en").resume };
const change = {
  kind: "set" as const,
  path: ["summary"],
  before: "Ancien résumé",
  after: "Nouveau résumé",
};
const proposal: ProposeResult = {
  status: "proposal",
  id: "proposal-1",
  changes: { fr: [change], en: [change] },
  resumes,
  corrections: [],
};

afterEach(cleanup);

function write(sentence: string) {
  fireEvent.change(screen.getByLabelText("Votre phrase"), { target: { value: sentence } });
  fireEvent.click(screen.getByRole("button", { name: "Proposer" }));
}

describe("Studio", () => {
  it("shows the change, then applies it only on demand", async () => {
    const apply = vi.fn(async () => "applied" as const);
    render(<Studio propose={async () => proposal} apply={apply} />);
    write("Plus court.");

    expect(await screen.findByText("Nouveau résumé")).toBeInTheDocument();
    expect(screen.getByText("Ancien résumé")).toBeInTheDocument();
    expect(apply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Appliquer" }));
    expect(await screen.findByText(/mis à jour/)).toBeInTheDocument();
    expect(apply).toHaveBeenCalledWith("proposal-1");
  });

  it("sends the answer to a question without the words of the question", async () => {
    const propose = vi
      .fn<(sentence: string) => Promise<ProposeResult>>()
      .mockResolvedValueOnce({ status: "question", question: "En quel mois ?", corrections: [] })
      .mockResolvedValue(proposal);
    render(<Studio propose={propose} apply={async () => "applied"} />);
    write("J'ai fini.");

    fireEvent.change(await screen.findByLabelText("En quel mois ?"), {
      target: { value: "En août." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Répondre" }));

    await waitFor(() => expect(propose).toHaveBeenLastCalledWith("J'ai fini.\nEn août."));
  });

  it("opens the wings only when a proposal is ready", async () => {
    const { container } = render(
      <Studio propose={async () => proposal} apply={async () => "applied"} />,
    );
    const wings = () => container.querySelector("[data-wings]")?.getAttribute("data-wings");
    expect(wings()).toBe("folded");

    write("Plus court.");
    await waitFor(() => expect(wings()).toBe("open"));
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(wings()).toBe("folded");
  });

  it("lists the mistakes of the sentence and fixes it on demand", async () => {
    const corrections = [{ from: "fini", to: "terminé" }];
    render(
      <Studio
        propose={async () => ({ status: "question", question: "Quand ?", corrections })}
        apply={async () => "applied"}
      />,
    );
    write("J'ai fini.");

    fireEvent.click(await screen.findByRole("button", { name: "Corriger ma phrase" }));
    expect(screen.getByLabelText("Votre phrase")).toHaveValue("J'ai terminé.");
    expect(screen.queryByRole("button", { name: "Corriger ma phrase" })).toBeNull();
  });

  it("reports a failure instead of a proposal", async () => {
    render(
      <Studio
        propose={async () => ({ status: "error", message: "Quota atteint" })}
        apply={async () => "applied"}
      />,
    );
    write("Plus court.");
    expect(await screen.findByRole("alert")).toHaveTextContent("Quota atteint");
  });
});
