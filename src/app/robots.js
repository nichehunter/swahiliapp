export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },

    sitemap: "https://swahiliexpi.co.tz/sitemap.xml",

    host: "https://swahiliexpi.co.tz",
  };
}
