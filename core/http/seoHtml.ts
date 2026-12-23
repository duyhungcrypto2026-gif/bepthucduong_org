export interface SeoPayload {
  meta: {
    title: string;
    description: string;
    canonical_url: string;
    noindex: boolean;
  };
  jsonLd: Record<string, unknown>[];
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Inject page-specific SEO meta tags, canonical URL, noindex directive, and
 * Schema.org JSON-LD blocks directly into HTML so `curl` and crawlers see full metadata.
 */
export function injectSeoIntoHtml(html: string, seo: SeoPayload): string {
  const safeTitle = escapeHtmlAttr(seo.meta.title);
  const safeDesc = escapeHtmlAttr(seo.meta.description);
  const safeCanonical = escapeHtmlAttr(seo.meta.canonical_url);

  const headAdditions = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    seo.meta.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '',
    ...seo.jsonLd.map(
      (schema) =>
        `<script type="application/ld+json" data-btd-jsonld="true">${JSON.stringify(schema).replace(
          /</g,
          '\\u003c'
        )}</script>`
    ),
  ]
    .filter(Boolean)
    .join('\n    ');

  return html
    .replace(/<title>.*?<\/title>/s, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace('</head>', `    ${headAdditions}\n  </head>`);
}
