import type { Dictionary } from "./en";

export const fr: Dictionary = {
  meta: {
    title: "jen-cv-automation : votre CV, en données",
    description:
      "Écrivez votre CV une seule fois en YAML. Obtenez des données validées, un PDF d'une page et une pull request dans votre portfolio. Open source, pensé pour économiser ce qu'il reste de votre santé mentale.",
  },
  nav: {
    label: "Principale",
    howItWorks: "Fonctionnement",
    why: "Pourquoi",
    demo: "Démo",
    github: "GitHub",
    language: "Langue",
  },
  hero: {
    eyebrow: "Automatisation de CV open source",
    titleLead: "Votre CV,",
    titleAccent: "en données.",
    subtitle:
      "Du YAML en entrée. Un PDF d'une page soigné et une pull request pour votre portfolio en sortie. Plus de Word, plus de copier-coller.",
    primary: "Voir comment ça marche",
    secondary: "Voir sur GitHub",
  },
  how: {
    eyebrow: "Fonctionnement",
    title: "D'un fichier YAML à votre portfolio",
    steps: [
      {
        title: "Écrire",
        text: "Un fichier YAML par langue. Un schéma strict refuse un champ manquant, vide ou inconnu.",
      },
      {
        title: "Vérifier",
        text: "Les deux langues doivent dire les mêmes faits. Les tests repèrent une coquille avant un recruteur.",
      },
      {
        title: "Imprimer",
        text: "Un vrai navigateur imprime la page en A4. Si le texte dépasse une page, le build échoue.",
      },
      {
        title: "Livrer",
        text: "Une GitHub Action ouvre une pull request dans le portfolio. Vous la relisez, vous la fusionnez.",
      },
    ],
  },
  why: {
    eyebrow: "Pourquoi",
    title: "Petit, volontairement",
    tiles: {
      languages: {
        value: "2",
        label: "langues",
        text: "Français et anglais aujourd'hui, conçu pour en ajouter d'autres.",
      },
      pages: { value: "1", label: "page", text: "A4, vérifiée à chaque build." },
      secrets: {
        value: "0",
        label: "secret dans le dépôt",
        text: "Le téléphone vit dans un fichier ignoré par git et un secret de CI.",
      },
      review: {
        value: "PR",
        label: "jamais fusionnée seule",
        text: "Chaque mise à jour est une pull request relue d'abord.",
      },
      license: {
        value: "AGPL",
        label: "code ouvert",
        text: "Code sous AGPL-3.0. Le texte du CV reste tous droits réservés.",
      },
      stack: { label: "Construit avec" },
    },
    stack: ["Next.js", "TypeScript", "Zod", "Playwright", "Bun", "Biome"],
  },
  demo: {
    eyebrow: "Démo",
    title: "Ce qui entre, ce qui sort",
    subtitle: "Un CV fictif, rendu par le vrai composant.",
    yamlLabel: "content/resume.fr.yml",
    pageLabel: "Page A4",
    note: "Données fictives. Les vrais CV ne sont jamais publiés ici.",
  },
  cta: {
    eyebrow: "Open source",
    word: "Forkez-le",
    text: "Clonez-le, remplacez le YAML par le vôtre et publiez votre CV.",
    button: "Voir le dépôt",
  },
  footer: {
    made: "Créé par",
    linksLabel: "Liens personnels",
    portfolio: "Portfolio",
    github: "GitHub",
    linkedin: "LinkedIn",
    license: "Code : AGPL-3.0. Contenu personnel : tous droits réservés.",
  },
};
