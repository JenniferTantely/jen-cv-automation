import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { resumeLabels } from "@/lib/resume/labels";
import type { Resume as ResumeData } from "@/lib/resume/schema";
import "./resume.css";
import config from "../../../cv.config";

type Entry = ResumeData["education"][number];

/** Highlights what sits at a path of the resume, such as "experience.0.stack". */
type Mark = (path: string, content: ReactNode) => ReactNode;

const marker =
  (marks?: ReadonlySet<string>): Mark =>
  (path, content) =>
    marks?.has(path) ? <mark className="changed">{content}</mark> : content;

function Heading({
  path,
  mark,
  title,
  org,
  period,
  orgField = "org",
}: {
  path: string;
  mark: Mark;
  title: string;
  org: string;
  period: string;
  orgField?: string;
}) {
  return (
    <div className="row">
      <p className="title">
        <b>{mark(`${path}.title`, title)}</b>{" "}
        <span className="org">| {mark(`${path}.${orgField}`, org)}</span>
      </p>
      <span className="period">{mark(`${path}.period`, period)}</span>
    </div>
  );
}

function EntryList({
  section,
  entries,
  marks,
}: {
  section: string;
  entries: Entry[];
  marks?: ReadonlySet<string>;
}) {
  const mark = marker(marks);
  return entries.map((entry, index) => {
    const path = `${section}.${index}`;
    return (
      <div
        className={marks?.has(path) ? "item tight changed" : "item tight"}
        key={`${entry.title}-${entry.period}`}
      >
        <Heading
          path={path}
          mark={mark}
          title={entry.title}
          org={entry.org}
          period={entry.period}
        />
        {entry.note ? <p className="text">{entry.note}</p> : null}
      </div>
    );
  });
}

/**
 * One A4 page. The phone number is not part of the data: the PDF build fills the empty
 * `data-phone-slot` element, so the web page never carries it.
 */
export function Resume({
  resume,
  photo = config.resume.photo,
  marks,
}: {
  resume: ResumeData;
  photo?: string | null;
  /** Paths to highlight, to show what a proposal changes. */
  marks?: ReadonlySet<string>;
}) {
  const mark = marker(marks);
  const entry = (path: string) => (marks?.has(path) ? "item changed" : "item");
  const { basics } = resume;
  const labels = resumeLabels[resume.lang];

  return (
    <article
      className="resume"
      lang={resume.lang}
      style={{ "--violet": config.resume.accentColor } as CSSProperties}
    >
      <div className="bar" />
      <header>
        {photo ? (
          <Image
            className="photo"
            src={photo}
            alt={basics.name}
            width={315}
            height={315}
            priority
            unoptimized
          />
        ) : null}
        <div>
          <p className="name">{basics.name}</p>
          <h1 className="role">{mark("basics.role", basics.role)}</h1>
          <p className="contact">
            <span data-phone-slot />
            {basics.email}
            <span className="sep">|</span>
            {basics.location}
            <br />
            {basics.links.map((link, index) => (
              <span key={link.url}>
                {index > 0 ? <span className="sep">|</span> : null}
                <a href={link.url}>{link.label}</a>
              </span>
            ))}
          </p>
        </div>
      </header>

      <section>
        <h2>
          <span>{labels.summary}</span>
        </h2>
        <p>{mark("summary", resume.summary)}</p>
      </section>

      <section>
        <h2>
          <span>{labels.skills}</span>
        </h2>
        {resume.skills.map((skill, index) => (
          <p className="skill" key={skill.category}>
            <b>
              {skill.category}
              {labels.colon}
            </b>{" "}
            {mark(`skills.${index}.items`, skill.items)}
          </p>
        ))}
      </section>

      <section>
        <h2>
          <span>{labels.experience}</span>
        </h2>
        {resume.experience.map((job, index) => {
          const path = `experience.${index}`;
          return (
            <div className={entry(path)} key={`${job.org}-${job.period}`}>
              <Heading
                path={path}
                mark={mark}
                title={job.title}
                org={job.org}
                period={job.period}
              />
              <ul>
                {job.bullets.map((bullet, i) => (
                  <li key={bullet}>{mark(`${path}.bullets.${i}`, bullet)}</li>
                ))}
              </ul>
              <p className="stack">
                <b>Stack{labels.colon}</b> {mark(`${path}.stack`, job.stack)}
              </p>
            </div>
          );
        })}
      </section>

      <section>
        <h2>
          <span>{labels.projects}</span>
        </h2>
        {resume.projects.map((project, index) => {
          const path = `projects.${index}`;
          return (
            <div className={entry(path)} key={project.title}>
              <Heading
                path={path}
                mark={mark}
                title={project.title}
                org={project.tag}
                orgField="tag"
                period={project.period}
              />
              <p className="text">{mark(`${path}.text`, project.text)}</p>
              <p className="stack">
                <b>Stack{labels.colon}</b> {mark(`${path}.stack`, project.stack)}
              </p>
            </div>
          );
        })}
      </section>

      <section>
        <h2>
          <span>{labels.education}</span>
        </h2>
        <EntryList section="education" entries={resume.education} marks={marks} />
      </section>

      {resume.training.length > 0 ? (
        <section>
          <h2>
            <span>{labels.training}</span>
          </h2>
          <EntryList section="training" entries={resume.training} marks={marks} />
        </section>
      ) : null}

      <p className="skill" style={{ marginTop: "3.2mm" }}>
        <b>
          {labels.languages}
          {labels.colon}
        </b>{" "}
        {mark("languages", resume.languages)}
      </p>
    </article>
  );
}
