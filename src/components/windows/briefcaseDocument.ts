import { aboutJourney, aboutProfile } from "@/data/about";
import { contactMethods } from "@/data/contact";
import { homeAutomation } from "@/data/homeAutomation";
import {
  education,
  experiences,
  honors,
  languages,
  openSourceContributions,
  publicationsByYear,
} from "@/data/professional";
import { projects } from "@/data/projects";
import type { ExplorerFile } from "@/types/explorer";
import { briefcasePrintStyles } from "./briefcasePrintStyles";

export const floppyCapacity = 1_474_560;
export const floppyClusterSize = 512;
// Boot sector, two nine-sector FATs, and fourteen root directory sectors.
export const floppyDataCapacity = floppyCapacity - 33 * floppyClusterSize;
const site = "https://www.machadolucas.me";

type BriefcaseArticle = {
  id: string;
  item: ExplorerFile;
  source: string;
};

export const briefcaseFolders = [
  { name: "Projects", path: "projects", files: projects },
  { name: "Home Automation", path: "home-automation", files: homeAutomation },
].map(({ name, path, files }) => ({
  name,
  articles: files.map((item): BriefcaseArticle => ({
    id: `${path}-${item.slug}`,
    item,
    source: `${site}/responsive/${path}/${item.slug}`,
  })),
}));

export const briefcasePapers = publicationsByYear.flatMap((publication) =>
  publication.pdf?.startsWith("/")
    ? [{ path: publication.pdf, title: publication.title }]
    : [],
);

export type BriefcaseSelection = {
  resume: boolean;
  pictures: boolean;
  articles: ReadonlySet<string>;
  papers: ReadonlySet<string>;
};

const escapeHtml = (value: string) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function linkUrl(href: string, base: string) {
  if (!href.trim()) return null;
  try {
    const url = new URL(href, base);
    if (["https:", "http:", "mailto:", "tel:"].includes(url.protocol)) return url;
  } catch {
    // Leave invalid source links as readable text.
  }
  return null;
}

function onlineLink(href: string, label: string, base = site) {
  const url = linkUrl(href, base);
  return url
    ? `<a href="${escapeHtml(url.href)}" rel="noreferrer">${escapeHtml(label)}</a>`
    : escapeHtml(label);
}

const rasterTypes = new Map([
  ["jpg", "image/jpeg"], ["jpeg", "image/jpeg"], ["png", "image/png"],
  ["gif", "image/gif"], ["webp", "image/webp"], ["avif", "image/avif"],
]);

function localPicture(url: URL | null) {
  if (url?.origin !== site) return null;
  const extension = url.pathname.split(".").pop()?.toLowerCase();
  const type = rasterTypes.get(extension ?? "");
  return type ? { path: url.pathname, type } : null;
}

function parseFragment(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content;
}

const textElements = new Set([
  "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em",
  "i", "s", "del", "code", "pre", "blockquote", "ol", "ul", "li", "dl", "dt", "dd",
  "table", "thead", "tfoot", "tbody", "tr", "th", "td", "caption", "figcaption",
  "figure", "kbd", "samp", "sup", "sub", "details", "summary", "small", "mark", "u",
]);
const removedElements = new Set(["script", "style", "iframe", "object", "embed", "template"]);
const voidElements = new Set(["br", "hr"]);

type Asset = { path: string; type: string };
type Files = ReadonlyMap<string, string>;

function pictureHtml(src: string, alt: string, base: string, files: Files) {
  const url = linkUrl(src, base);
  const picture = localPicture(url);
  const embedded = picture && files.get(picture.path);
  if (embedded) return `<img src="${embedded}" alt="${escapeHtml(alt)}">`;
  const label = alt || "Image from the original write-up";
  return `<span class="picture-reference">${escapeHtml(label)}${url ? ` (${onlineLink(url.href, "view image online")})` : ""}</span>`;
}

function fragmentHtml(fragment: Node, base: string, files: Files): string {
  return Array.from(fragment.childNodes, (node) => {
    if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent ?? "");
    if (!(node instanceof Element) || removedElements.has(node.localName)) return "";
    if (node.localName === "img") {
      return pictureHtml(node.getAttribute("src") ?? "", node.getAttribute("alt") ?? "", base, files);
    }
    const children = fragmentHtml(node, base, files);
    if (node.localName === "a") {
      const url = linkUrl(node.getAttribute("href") ?? "", base);
      return url ? `<a href="${escapeHtml(url.href)}" rel="noreferrer">${children}</a>` : children;
    }
    if (!textElements.has(node.localName)) return children;
    // Keep an article's heading structure below its title.
    const tag = /^h[1-6]$/.test(node.localName)
      ? `h${Math.min(6, Number(node.localName[1]) + 2)}`
      : node.localName;
    const start = node.localName === "ol" ? node.getAttribute("start") : null;
    const attributes = start && /^-?\d+$/.test(start) ? ` start="${start}"` : "";
    return voidElements.has(tag) ? `<${tag}>` : `<${tag}${attributes}>${children}</${tag}>`;
  }).join("");
}

async function readAsset({ path, type }: Asset, signal: AbortSignal) {
  const response = await fetch(path, { signal, mode: "same-origin", redirect: "error" });
  if (!response.ok) throw new Error(`Could not load ${path}`);
  const blob = await response.blob();
  signal.throwIfAborted();
  if (blob.type !== type || blob.size === 0) throw new Error(`Unexpected file at ${path}`);
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => reader.abort();
    reader.addEventListener("loadend", () => {
      signal.removeEventListener("abort", abort);
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(reader.error ?? new Error(`Could not read ${path}`));
    });
    signal.addEventListener("abort", abort, { once: true });
    reader.readAsDataURL(blob);
  });
}

function list(values: readonly string[]) {
  return values.length ? `<ul>${values.map((value) => `<li>${escapeHtml(value)}</li>`).join("")}</ul>` : "";
}

function resumeHtml(files: Files, pictures: boolean) {
  const { portrait } = aboutProfile;
  const photo = pictures ? pictureHtml(portrait.src, portrait.alt, site, files) : "";
  return `<section id="resume" class="resume">
    <h2>Résumé</h2>
    ${photo}
    ${[...aboutProfile.summary, ...aboutJourney.paragraphs, aboutJourney.closingParagraph]
      .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
    <h3>Experience</h3>
    ${experiences.map((experience) => `<article class="resume-entry">
      <h4>${escapeHtml(experience.company)}</h4>
      ${list(experience.roles.map((role) => `${role.title} · ${role.period} · ${role.location}`))}
      ${list(experience.highlights ?? [])}
    </article>`).join("")}
    <h3>Education</h3>
    ${education.map((entry) => `<article class="resume-entry">
      <h4>${escapeHtml(entry.institution)}</h4><p>${escapeHtml(entry.degree)} · ${escapeHtml(entry.years)}</p>
      ${(entry.details ?? []).map((detail) => `<p>${fragmentHtml(parseFragment(detail), site, files)}</p>`).join("")}
    </article>`).join("")}
    <h3>Selected open-source contributions</h3>
    ${openSourceContributions.map((contribution) => `<article class="resume-entry">
      <h4>${escapeHtml(contribution.project)} · ${escapeHtml(contribution.title)}</h4>
      <p>${escapeHtml(contribution.description)}</p>
      <p>${contribution.links.map((link) => onlineLink(link.href, link.label)).join(" · ")}</p>
    </article>`).join("")}
    <h3>Publications</h3>
    ${publicationsByYear.map((publication) => {
      const data = publication.pdf && files.get(publication.pdf);
      const filename = publication.pdf?.split("/").at(-1) ?? "publication.pdf";
      return `<article class="resume-entry">
        <h4>${escapeHtml(publication.title)} (${publication.year})</h4>
        <p>${escapeHtml(publication.citation)}</p>
        <p>${[
          publication.href ? onlineLink(publication.href, "Publication online") : "",
          data ? `<a href="${data}" download="${escapeHtml(filename)}">Save embedded PDF</a>`
            : publication.pdf ? onlineLink(publication.pdf, "PDF online") : "",
          publication.code ? onlineLink(publication.code, "Source code online") : "",
        ].filter(Boolean).join(" · ")}</p>
      </article>`;
    }).join("")}
    <h3>Awards and scholarships</h3>
    ${list(honors.map((honor) => `${honor.title} · ${honor.subtitle}`))}
    <h3>Languages</h3>
    ${list(languages.map((language) => `${language.name} · ${language.level}`))}
  </section>`;
}

function portfolioHtml(
  selection: BriefcaseSelection,
  articles: { article: BriefcaseArticle; fragment: DocumentFragment }[],
  files: Files,
) {
  const name = escapeHtml(aboutProfile.name);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${name} | Offline portfolio</title><style>${briefcasePrintStyles}</style></head>
<body><main id="top">
  <header class="masthead"><h1>${name}</h1><p>Software engineering, AI and research</p></header>
  <address>${contactMethods.slice(0, 3).map((method) => onlineLink(method.href, method.value)).join("<br>")}</address>
  <p class="screen-only">This file works offline. Links to original sources and references need an internet connection. Use your browser’s Print command to print or save as PDF.</p>
  <nav class="screen-only" aria-label="Contents"><h2>Contents</h2><ul>
    ${selection.resume ? '<li><a href="#resume">Résumé</a></li>' : ""}
    ${articles.map(({ article }) => `<li><a href="#${article.id}">${escapeHtml(article.item.title)}</a></li>`).join("")}
  </ul></nav>
  ${selection.resume ? resumeHtml(files, selection.pictures) : ""}
  ${articles.map(({ article, fragment }) => `<article class="write-up" id="${article.id}">
    <header><h2>${escapeHtml(article.item.title)}</h2>
      ${article.item.summary ? `<p>${escapeHtml(article.item.summary)}</p>` : ""}
      ${article.item.date ? `<time datetime="${escapeHtml(article.item.date)}">${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(article.item.date))}</time>` : ""}
    </header>
    ${fragmentHtml(fragment, article.source, files)}
    ${article.item.tags.length ? `<p class="tags">${escapeHtml(article.item.tags.join(" · "))}</p>` : ""}
    <footer>${onlineLink(article.source, "Original write-up online")} <a class="screen-only" href="#top">Back to contents</a></footer>
  </article>`).join("")}
</main></body></html>`;
}

export async function buildBriefcase(selection: BriefcaseSelection, signal: AbortSignal) {
  const articles = briefcaseFolders.flatMap((folder) => folder.articles)
    .filter((article) => selection.articles.has(article.id))
    .map((article) => ({ article, fragment: parseFragment(article.item.contentHtml) }));
  const assets = new Map<string, Asset>();
  if (selection.pictures) {
    const pictures = articles.flatMap(({ article, fragment }) =>
      Array.from(fragment.querySelectorAll("img"), (image) =>
        localPicture(linkUrl(image.getAttribute("src") ?? "", article.source)),
      ),
    );
    if (selection.resume) pictures.push(localPicture(linkUrl(aboutProfile.portrait.src, site)));
    for (const picture of pictures) if (picture) assets.set(picture.path, picture);
  }
  if (selection.resume) {
    for (const paper of briefcasePapers) {
      if (selection.papers.has(paper.path)) assets.set(paper.path, { path: paper.path, type: "application/pdf" });
    }
  }

  const results = await Promise.allSettled(Array.from(assets.values(), async (asset) =>
    [asset.path, await readAsset(asset, signal)] as const,
  ));
  signal.throwIfAborted();
  const files = new Map(results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []));
  return {
    blob: new Blob([portfolioHtml(selection, articles, files)], { type: "text/html;charset=utf-8" }),
    missing: assets.size - files.size,
  };
}
