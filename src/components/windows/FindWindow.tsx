import { useRef, useState } from "react";
import { Button } from "@react95/core/Button";
import { Input } from "@react95/core/Input";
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
  const field = useRef<HTMLInputElement>(null);
  const resultList = useRef<HTMLDivElement>(null);
  function clearSearch() {
    setQuery("");
    field.current?.focus();
  }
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
      <label htmlFor="find-query" accessKey="n">
        <u>N</u>amed or containing text
      </label>
      <form
        className="find-query-row"
        onSubmit={(event) => {
          event.preventDefault();
          resultList.current?.querySelector<HTMLElement>("a,button")?.click();
        }}
      >
        <Input
          ref={field}
          id="find-query"
          type="text"
          role="searchbox"
          enterKeyHint="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") clearSearch();
          }}
        />
        <Button type="button" disabled={!query} onClick={clearSearch}>
          Clear
        </Button>
      </form>
      <div className="find-results" ref={resultList}>
        <ul>
          {matches.map((row) => {
            const columns = (
              <>
                <span>{row.name}</span>
                <small>{row.folder}</small>
              </>
            );
            const article = row.article;
            return (
              <li key={row.folder + row.name}>
                {article ? (
                  <button aria-label={row.name} onClick={() => onOpen(article)}>
                    {columns}
                  </button>
                ) : (
                  <a aria-label={row.name} href={row.href}>
                    {columns}
                  </a>
                )}
              </li>
            );
          })}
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
