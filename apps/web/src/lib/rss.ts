export interface RssChannel {
  title: string;
  link: string;
  self: string;
  description: string;
}

export interface RssItem {
  title: string;
  link: string;
  guid: string;
  description: string;
  pubDate: Date;
  categories: string[];
  author: string;
}

/** Escapes text for XML element content and attribute values. */
export const xmlEscape = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export function buildRss(channel: RssChannel, items: RssItem[]): string {
  const last = items.reduce<Date | null>((m, i) => (!m || i.pubDate > m ? i.pubDate : m), null);
  const body = items
    .map(
      (i) => `    <item>
      <title>${xmlEscape(i.title)}</title>
      <link>${xmlEscape(i.link)}</link>
      <guid isPermaLink="true">${xmlEscape(i.guid)}</guid>
      <pubDate>${i.pubDate.toUTCString()}</pubDate>
      <dc:creator>${xmlEscape(i.author)}</dc:creator>
      <description>${xmlEscape(i.description)}</description>
${i.categories.map((c) => `      <category>${xmlEscape(c)}</category>`).join('\n')}
    </item>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${xmlEscape(channel.title)}</title>
    <link>${xmlEscape(channel.link)}</link>
    <description>${xmlEscape(channel.description)}</description>
    <language>en-ke</language>
    <atom:link href="${xmlEscape(channel.self)}" rel="self" type="application/rss+xml"/>
${last ? `    <lastBuildDate>${last.toUTCString()}</lastBuildDate>\n` : ''}${body}
  </channel>
</rss>
`;
}
