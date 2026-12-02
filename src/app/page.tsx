import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="font-semibold text-4xl tracking-tight">Jennifer RAFATRO</h1>
      <p className="text-muted-foreground">Full-stack Developer</p>
      <nav aria-label="Resume" className="flex gap-6 underline underline-offset-4">
        <Link href="/resume/en">Resume (EN)</Link>
        <Link href="/resume/fr">Résumé (FR)</Link>
      </nav>
    </main>
  );
}
