import { defineConfig } from "blume";
import { filesystem, githubReleases } from "blume/sources";

// The renderer of preview images takes its WebAssembly build when it hears that there are no native addons.
if (process.versions.bless) Object.assign(process.versions, { webcontainer: "bless" });

export default defineConfig({
  title: "Bless",
  description: "A minimal JavaScript runtime in pure Blood, for Durable Objects and for Nub.",
  logo: "/logo.png",
  deployment: { site: "https://ryuzcorp.com", base: "/bless" },
  github: { owner: "ryuzcorp", repo: "bless", dir: "website" },
  content: {
    sources: [filesystem({ root: "docs" }), githubReleases({ prefix: "changelog", owner: "ryuzcorp", repo: "bless", prereleases: true })],
  },
  navigation: {
    repo: "https://github.com/ryuzcorp/bless",
    actions: [
      { href: "https://ryuzcorp.com/blade", label: "BLADE" },
      { href: "https://ryuzcorp.com", label: "Ryuz Corp" },
    ],
    sidebar: [
      { label: "Start", icon: "rocket", items: ["/", "/install", "/nub"] },
      { label: "Reference", icon: "book-open", items: ["/compatibility", "/embedding"] },
      { label: "Project", icon: "file-text", items: ["/contributing", "/changelog"] },
    ],
  },
  seo: { robots: true, sitemap: true },
  theme: { accent: { light: "#9a5b00", dark: "#f2b84b" }, radius: "md" },
});
