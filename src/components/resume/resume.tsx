import Image from "next/image";
import type { CSSProperties } from "react";
import { resumeLabels } from "@/lib/resume/labels";
import type { Resume as ResumeData } from "@/lib/resume/schema";
import "./resume.css";
import config from "../../../cv.config";

type Entry = ResumeData["education"][number];

function Heading({ title, org, period }: { title: string; org: string; period: string }) {
  return (
    <div className="row">
      <p className="title">
        <b>{title}</b> <span className="org">| {org}</span>
      </p>
      <span className="period">{period}</span>
    </div>
  );
}

function EntryList({ entries }: { entries: Entry[] }) {
  return entries.map((entry) => (
    <div className="item tight" key={`${entry.title}-${entry.period}`}>
      <Heading title={entry.title} org={entry.org} period={entry.period} />
      {entry.note ? <p className="text">{entry.note}</p> : null}
    </div>
  ));
}

/**
 * One A4 page. The phone number is not part of the data: the PDF build fills the empty
 * `data-phone-slot` element, so the web page never carries it.
 */
export function Resume({
  resume,
  photo = config.resume.photo,
}: {
  resume: ResumeData;
  photo?: string | null;
}) {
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
          <h1 className="role">{basics.role}</h1>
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
        <p>{resume.summary}</p>
      </section>

      <section>
        <h2>
          <span>{labels.skills}</span>
        </h2>
        {resume.skills.map((skill) => (
          <p className="skill" key={skill.category}>
            <b>
              {skill.category}
              {labels.colon}
            </b>{" "}
            {skill.items}
          </p>
        ))}
      </section>

      <section>
        <h2>
          <span>{labels.experience}</span>
        </h2>
        {resume.experience.map((job) => (
          <div className="item" key={`${job.org}-${job.period}`}>
            <Heading title={job.title} org={job.org} period={job.period} />
            <ul>
              {job.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <p className="stack">
              <b>Stack{labels.colon}</b> {job.stack}
            </p>
          </div>
        ))}
      </section>

      <section>
        <h2>
          <span>{labels.projects}</span>
        </h2>
        {resume.projects.map((project) => (
          <div className="item" key={project.title}>
            <Heading title={project.title} org={project.tag} period={project.period} />
            <p className="text">{project.text}</p>
            <p className="stack">
              <b>Stack{labels.colon}</b> {project.stack}
            </p>
          </div>
        ))}
      </section>

      <section>
        <h2>
          <span>{labels.education}</span>
        </h2>
        <EntryList entries={resume.education} />
      </section>

      {resume.training.length > 0 ? (
        <section>
          <h2>
            <span>{labels.training}</span>
          </h2>
          <EntryList entries={resume.training} />
        </section>
      ) : null}

      <p className="skill" style={{ marginTop: "3.2mm" }}>
        <b>
          {labels.languages}
          {labels.colon}
        </b>{" "}
        {resume.languages}
      </p>
    </article>
  );
}
