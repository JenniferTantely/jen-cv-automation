import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { resumeLabels } from "@/lib/resume/labels";
import { loadResume } from "@/lib/resume/load";
import { resumeSchema } from "@/lib/resume/schema";
import { Resume } from "./resume";

describe.each(resumeSchema.shape.lang.options)("Resume (%s)", (lang) => {
  const data = loadResume(lang);

  it("shows the role as the main heading", () => {
    render(<Resume resume={data} />);

    expect(screen.getByRole("heading", { level: 1, name: data.basics.role })).toBeVisible();
  });

  it("shows every section in the right language", () => {
    render(<Resume resume={data} />);
    const labels = resumeLabels[lang];

    for (const title of [
      labels.summary,
      labels.skills,
      labels.experience,
      labels.projects,
      labels.education,
      labels.training,
    ]) {
      expect(screen.getByRole("heading", { level: 2, name: title })).toBeVisible();
    }
  });

  it("lists every job and project", () => {
    render(<Resume resume={data} />);

    for (const job of data.experience) expect(screen.getByText(job.title)).toBeVisible();
    for (const project of data.projects) expect(screen.getByText(project.title)).toBeVisible();
  });

  it("links to the profiles from the data", () => {
    render(<Resume resume={data} />);

    for (const link of data.basics.links) {
      expect(screen.getByRole("link", { name: link.label })).toHaveAttribute("href", link.url);
    }
  });

  it("leaves the phone slot empty, so the web page carries no phone number", () => {
    const { container } = render(<Resume resume={data} />);

    expect(container.querySelector("[data-phone-slot]")).toBeEmptyDOMElement();
  });
});
