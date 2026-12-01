import Image from "next/image";
import Link from "next/link";
import { projects } from "@/data/projects";
import { homeAutomation } from "@/data/homeAutomation";
import { contactMethods } from "@/data/contact";

const work = [
  {
    collection: "Projects",
    path: "projects",
    item: projects.find((entry) => entry.slug === "virtual-home"),
  },
  {
    collection: "Projects",
    path: "projects",
    item: projects.find((entry) => entry.slug === "nas-drop"),
  },
  {
    collection: "Home Automation",
    path: "home-automation",
    item: homeAutomation.find(
      (entry) => entry.slug === "kindle-home-assistant-dashboard",
    ),
  },
];

export default function ResponsiveIndexPage() {
  return (
    <div className="portfolio-index">
      <section className="portfolio-intro">
        <div>
          <h1>Lucas Machado</h1>
          <p className="portfolio-role">
            Head of Software and AI at Demola Global
          </p>
          <p>
            I build software for people working together, from team
            recommendations at Demola to open-source tools for the connected
            home. I’m based in Tampere, Finland.
          </p>
          <nav aria-label="Profile">
            <Link href="/responsive/professional">
              Experience &amp; research
            </Link>
            <Link href="/responsive/about">About me</Link>
            <Link href="/responsive/contact">Contact</Link>
          </nav>
        </div>
        <Image
          src="/lucas.png"
          alt="Portrait of Lucas Machado"
          width={240}
          height={240}
          priority
        />
      </section>
      <section aria-labelledby="selected-work">
        <h2 id="selected-work">Selected work</h2>
        <ul className="selected-work">
          {work.map(
            ({ collection, path, item }) =>
              item && (
                <li key={item.slug}>
                  <Link href={`/responsive/${path}/${item.slug}`}>
                    <span>
                      <small>{collection}</small>
                      <strong>{item.title}</strong>
                      <span>{item.summary}</span>
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ),
          )}
        </ul>
        <nav aria-label="Browse collections">
          <Link href="/responsive/projects">All projects</Link>
          <Link href="/responsive/home-automation">Home automation</Link>
        </nav>
      </section>
      <footer>
        <h2>Get in touch</h2>
        <nav aria-label="Get in touch">
          {contactMethods.slice(0, 3).map((method) => (
            <a key={method.label} href={method.href}>
              {method.label === "Email" ? method.value : method.label}
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
