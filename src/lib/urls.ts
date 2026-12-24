/** Links may point at the web, at mail, or inside this site. Everything else is dropped. */
export function safeHref(url: string): string | undefined {
  const value = url.trim();
  if (value.startsWith('#') || (value.startsWith('/') && !/^\/[\\/]/.test(value))) return value;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

/** Folders that hold files. Everything else on this site is a page. */
export const isFile = (url: string) => /^\/(?:media|art|shots)\//.test(url);

/** The address of the first picture in a text that is ours, or nothing. */
export const firstImage = (markdown: string) =>
  [...markdown.matchAll(/!\[[^\]]*\]\(([^\s)]+)/g)].map(([, url]) => ownImage(url!)?.src).find(Boolean) ?? '';

/** Pictures are only ever served from this site. `#1280x720` after the address carries the size. */
export function ownImage(url: string): { src: string; width?: number; height?: number } | undefined {
  const match = /^(\/(?:media|art|shots)\/[\w./-]+?)(?:#(\d{1,5})x(\d{1,5}))?$/.exec(url.trim());
  if (!match || match[1]!.includes('..')) return undefined;
  return { src: match[1]!, ...(match[2] ? { width: Number(match[2]), height: Number(match[3]) } : {}) };
}
