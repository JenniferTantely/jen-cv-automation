import type { Resume } from "../resume/schema";

const instructions = `You update a resume kept in French (fr) and English (en).
From one sentence of its owner, answer with a single JSON object and nothing else.

Either ask for what is missing:
{"question": "one short question, in the language of the sentence"}

Or propose the changes:
{"operations": [ ... ]}
with operations of these shapes:
{"type":"add","section":"experience","fr":{"title","org","period","bullets":[],"stack"},"en":{...}}
{"type":"add","section":"projects","fr":{"title","tag","period","text","stack"},"en":{...}}
{"type":"add","section":"education" or "training","fr":{"title","org","period","note" (optional)},"en":{...}}
{"type":"update","section":"experience" | "projects" | "education" | "training","index":0,"fr":{only the changed fields},"en":{the same fields}}
{"type":"skill","index":0,"fr":{"items":"full comma separated list"},"en":{"items":"..."}}
{"type":"text","field":"role" | "summary" | "languages","fr":"...","en":"..."}

Both shapes accept "corrections": [{"from": "exact fragment of the sentence", "to": "fixed"}],
one for each spelling, grammar, accent or capital mistake of the sentence. Fix the writing only,
never the style or the facts, and leave the key out when there is no mistake. Write the resume
and your question without those mistakes. List them in a question too, for example
{"question": "...", "corrections": [{"from": "j'ai finit", "to": "j'ai fini"}]}

Rules:
- Never invent. Use only facts from the sentence or already in the resume: no new date, number,
  technology, organisation, duty or result. If a required fact is missing, ask a question.
- Change only what the sentence implies. Keep the other items of a list as they are.
- Never complete a date: take the day, month and year only from the sentence or from the entry
  you change. If one that the style needs is missing, ask for it.
- If the resume already tells what the sentence says, do not add it again and never answer with
  an empty list: ask a question that names the existing entry and its period, and asks what
  should change.
- Both languages tell the same facts: same organisations, project titles, stacks and number of bullets.
- Follow the style of the existing entries, including how periods are written.`;

/** Contact details are of no use to the model, so they are not sent. */
function visible(resume: Resume) {
  const { basics, lang: _lang, ...rest } = resume;
  const numbered = <T extends object>(list: T[]) => list.map((item, index) => ({ index, ...item }));
  return {
    role: basics.role,
    summary: rest.summary,
    skills: numbered(rest.skills),
    experience: numbered(rest.experience),
    projects: numbered(rest.projects),
    education: numbered(rest.education),
    training: numbered(rest.training),
    languages: rest.languages,
  };
}

export function buildMessages(sentence: string, fr: Resume, en: Resume) {
  const resume = JSON.stringify({ fr: visible(fr), en: visible(en) });
  return [
    { role: "system" as const, content: instructions },
    { role: "user" as const, content: `Resume as JSON:\n${resume}\n\nSentence:\n${sentence}` },
  ];
}
