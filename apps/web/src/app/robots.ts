import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// Built per request so the sitemap URL follows the deployment's NEXT_PUBLIC_SITE_URL, not the build machine's.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Member pages and the API are never indexed. Shared CV links also send noindex headers (`/{handle}/cv/{token}`).
        disallow: ['/api/', '/account', '/sign-in', '/*/cv/'],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
