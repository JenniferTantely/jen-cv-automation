// Everything that belongs to the owner of this repository, apart from the resume itself
// (content/) and the photo (public/assets/). If you fork the project, start here, then
// follow docs/forking.md.
import { defineConfig } from "./src/lib/config";

export default defineConfig({
  author: {
    name: "Jennifer Rafatro",
    // The links below are optional: remove a line to hide it.
    portfolioUrl: "https://portfolio-jennifer.vercel.app/",
    githubUrl: "https://github.com/JenniferTantely",
    linkedinUrl: "https://www.linkedin.com/in/jennifer-rafatro-a1b5172a0/",
  },
  repositoryUrl: "https://github.com/JenniferTantely/jen-cv-automation",
  resume: {
    // A file under public/, or null for no photo.
    photo: "/assets/photo.png",
    accentColor: "#5b2d91",
    // Name of the PDF files; {lang} becomes fr or en.
    pdfName: "cv_jennifer_{lang}.pdf",
  },
  // Where the PDFs are published, or null if you have no portfolio repository.
  portfolio: {
    repository: "JenniferTantely/portfolio-jennifer",
    branch: "main",
    // Folder of the PDFs inside that repository.
    pdfFolder: "public/docs",
    // Local copy used by "bun run sync", relative to this repository.
    localPath: "../portfolio-jennifer",
  },
});
