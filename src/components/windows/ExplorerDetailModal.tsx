import type { Article } from "../desktop/types";

export default function ExplorerDetailModal({ article }: { article: Article }) {
  const { item, collection } = article;
  return (
    <div className="article-window">
      <div className="article-location">
        <span>Location</span>
        <span>
          {[
            "C:",
            "Desktop",
            collection === "projects" ? "Projects" : "Home Automation",
            item.fileName,
          ].join("\\")}
        </span>
      </div>
      <article className="article-paper">
        <h1>{item.title}</h1>
        {item.date && (
          <time dateTime={item.date}>
            {new Date(item.date).toLocaleDateString("en-GB", {
              dateStyle: "medium",
              timeZone: "UTC",
            })}
          </time>
        )}
        <div
          className="browser-markdown"
          dangerouslySetInnerHTML={{ __html: item.contentHtml }}
        />
        {item.tags.length > 0 && (
          <p className="article-tags">{item.tags.join(" · ")}</p>
        )}
      </article>
      <div className="window-status-bar">{item.fileName}</div>
    </div>
  );
}
