import { defineConfig } from "blume";

export default defineConfig({
  title: "Bless",
  description: "A minimal JavaScript runtime in pure Blood, for Durable Objects and for Nub.",
  logo: "/logo.png",
  deployment: { site: "https://ryuzcorp.com", base: "/bless" },
  github: { owner: "ryuzcorp", repo: "bless", dir: "website" },
  navigation: {
    repo: "https://github.com/ryuzcorp/bless",
    actions: [
      { href: "https://ryuzcorp.com/blade", label: "BLADE" },
      { href: "https://ryuzcorp.com", label: "Ryuz Corp" },
    ],
    sidebar: [
      { label: "Start", icon: "rocket", items: ["/", "/install", "/nub"] },
      { label: "Reference", icon: "book-open", items: ["/compatibility", "/embedding"] },
      { label: "Project", icon: "file-text", items: ["/contributing"] },
    ],
  },
  seo: { robots: true, sitemap: true },
  theme: { accent: { light: "#9a5b00", dark: "#f2b84b" }, radius: "md" },
});
