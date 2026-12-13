import type { Plugin } from "vite";

type Options = {
  /** URL publique complète, avec le chemin éventuel. Vide tant qu'elle n'est pas connue. */
  siteUrl: string;
  base: string;
  errorReportUrl: string;
};

export function contentSecurityPolicy(errorReportUrl: string): string {
  const connect = errorReportUrl ? `'self' ${new URL(errorReportUrl).origin}` : "'self'";
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src ${connect}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

function notFoundPage(base: string): string {
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <title>Page introuvable – Todo Priority</title>
    <link rel="icon" type="image/svg+xml" href="${base}favicon.svg" />
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-content: center; text-align: center;
             padding: 1rem; background: #0f172a; color: #e2e8f0; font-family: system-ui, sans-serif; }
      a { color: #38bdf8; }
    </style>
  </head>
  <body>
    <main>
      <h1>Page introuvable</h1>
      <p>Cette adresse n'existe pas.</p>
      <p><a href="${base}">Revenir à mes tâches</a></p>
    </main>
  </body>
</html>
`;
}

/** Ajoute à la compilation la CSP, les balises d'URL absolue, 404.html, robots.txt et sitemap.xml. */
export function siteFiles({ siteUrl, base, errorReportUrl }: Options): Plugin {
  const url = siteUrl ? new URL(siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`).href : "";

  return {
    name: "site-files",
    apply: "build",
    transformIndexHtml() {
      const meta = (attrs: Record<string, string>, tag = "meta") => ({
        tag,
        attrs,
        injectTo: "head" as const,
      });
      return [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: contentSecurityPolicy(errorReportUrl) },
          injectTo: "head-prepend" as const,
        },
        ...(url
          ? [
              meta({ rel: "canonical", href: url }, "link"),
              meta({ property: "og:url", content: url }),
              meta({ property: "og:image", content: `${url}og-image.png` }),
              meta({ property: "og:image:width", content: "1200" }),
              meta({ property: "og:image:height", content: "630" }),
              meta({ property: "og:image:alt", content: "Todo Priority, liste de tâches" }),
              meta({ name: "twitter:card", content: "summary_large_image" }),
              meta({ name: "twitter:image", content: `${url}og-image.png` }),
            ]
          : [meta({ name: "twitter:card", content: "summary" })]),
      ];
    },
    generateBundle() {
      const emit = (fileName: string, source: string) =>
        this.emitFile({ type: "asset", fileName, source });
      emit("404.html", notFoundPage(base));
      emit("robots.txt", `User-agent: *\nAllow: /\n${url ? `\nSitemap: ${url}sitemap.xml\n` : ""}`);
      if (url) {
        emit(
          "sitemap.xml",
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url.replace(/&/g, "&amp;")}</loc></url>\n</urlset>\n`,
        );
      }
    },
  };
}
