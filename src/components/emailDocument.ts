/**
 * An email or preview body as a whole document for a sandboxed iframe: the server's HTML (values already encoded) with plain
 * styles and an explicit light background, so it reads the same whatever the page's colour scheme. The iframe has
 * `sandbox=""`, so nothing in it runs.
 */
export function previewDocument(html: string): string {
  return [
    '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light">',
    '<style>html{background:#fff;color-scheme:light;}',
    'body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1B2733;background:#fff;font-size:16px;',
    'line-height:1.5;margin:16px;}a{color:#1A4785;}h1,h2,h3{color:#153E5A;}</style>',
    `</head><body>${html}</body></html>`,
  ].join('');
}
