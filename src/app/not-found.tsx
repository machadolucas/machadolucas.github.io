import "./desktop.css";
import Link from "next/link";
import { FileFind } from "@react95/icons/FileFind";
import "@react95/core/GlobalStyle";
import "@react95/core/themes/win95.css";

export default function NotFound() {
  return (
    <main className="missing-desktop">
      <section className="missing-dialog" aria-labelledby="missing-title">
        <div className="missing-titlebar">Windows Explorer</div>
        <div className="missing-message">
          <FileFind variant="32x32_4" aria-hidden="true" />
          <div>
            <h1 id="missing-title">File not found</h1>
            <p>This address doesn’t point to a file on Lucas’s desktop.</p>
          </div>
        </div>
        <nav className="dialog-actions">
          <Link href="/" className="win-button">
            Desktop
          </Link>
          <Link href="/responsive" className="win-button">
            Web portfolio
          </Link>
        </nav>
      </section>
    </main>
  );
}
