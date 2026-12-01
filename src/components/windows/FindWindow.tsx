import { useState } from "react";
import { projects } from "@/data/projects";
import { homeAutomation } from "@/data/homeAutomation";
import { publicationsByYear } from "@/data/professional";
import { contactMethods } from "@/data/contact";
import type { Article } from "../desktop/types";

type Result = {
  name: string;
  folder: string;
  keywords: string;
  article?: Article;
  href?: string;
};
const results: Result[] = [
  ...projects.map((item) => ({
    name: item.title,
    folder: "Projects",
    keywords: [item.summary, ...item.tags].join(" "),
    article: { collection: "projects" as const, item },
  })),
  ...homeAutomation.map((item) => ({
    name: item.title,
    folder: "Home Automation",
    keywords: [item.summary, ...item.tags].join(" "),
    article: { collection: "home-automation" as const, item },
  })),
  ...publicationsByYear.map((item) => ({
    name: item.title,
    folder: "Research",
    keywords: [item.year, ...(item.keywords ?? [])].join(" "),
    href: item.href || item.pdf || "/responsive/professional",
  })),
  ...contactMethods.map((item) => ({
    name: item.label,
    folder: "Contact",
    keywords: item.value,
    href: item.href,
  })),
];
export default function FindWindow({
  onOpen,
}: {
  onOpen: (article: Article) => void;
}) {
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = terms.length
    ? results.filter((row) =>
        terms.every((term) =>
          [row.name, row.folder, row.keywords]
            .join(" ")
            .toLowerCase()
            .includes(term),
        ),
      )
    : [];
  return (
    <div className="find-window">
      <label htmlFor="find-query">
        <u>N</u>amed or containing text
      </label>
      <input
        id="find-query"
        type="search"
        className="win-input"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter")
            event.currentTarget.parentElement
              ?.querySelector<HTMLElement>(".find-results :is(a,button)")
              ?.click();
        }}
      />
      <div className="find-results">
        <ul>
          {matches.map((row) => (
            <li key={row.folder + row.name}>
              {row.article ? (
                <button onClick={() => row.article && onOpen(row.article)}>
                  {row.name}
                </button>
              ) : (
                <a href={row.href}>{row.name}</a>
              )}
              <small>{row.folder}</small>
            </li>
          ))}
        </ul>
      </div>
      <p role="status">
        {terms.length
          ? `${matches.length} item(s) found`
          : "Search projects, home automation, publications, and contacts."}
      </p>
    </div>
  );
}
