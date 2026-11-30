// Site constants usable from client and server.

/** Canonical origin. Read at runtime on the server (metadata, sitemap, feeds); not meant for client code. */
export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "bachtv";
export const GITHUB_URL = "https://github.com/faker6996";
export const UNDERVERSE_DOCS_URL = "https://underverse.infiniq.com.vn";
export const UNDERVERSE_NPM = "@underverse-ui/underverse";

export const absoluteUrl = (path = "/") =>
  /^https?:\/\//.test(path) ? path : `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;

/** Public navigation, in display order. Labels come from messages `nav.*`. */
export const NAV_ITEMS = [
  { key: "projects", href: "/projects" },
  { key: "blog", href: "/blog" },
  { key: "docs", href: "/docs" },
  { key: "about", href: "/about" },
  { key: "contact", href: "/contact" },
] as const;
