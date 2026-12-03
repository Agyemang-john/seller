import { MetadataRoute } from 'next';

// sitemap.xml for seller.negromart.com: the public pages that explain selling
// on Negromart (app/(main)). The dashboard, sign-in and sign-up steps are
// private and listed in robots.ts instead. No lastmod: these pages carry no
// real "changed on" date, and a fake one ("now") gets ignored.

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://seller.negromart.com').replace(/\/+$/, '');

const PAGES: [path: string, priority: number][] = [
  ['/', 1.0],
  ['/fulfillment', 0.8],
  ['/shipping', 0.8],
  ['/advertising', 0.7],
  ['/returns', 0.7],
  ['/tutorials', 0.7],
  ['/shipping-api', 0.6],
  ['/developer-portal', 0.6],
  ['/community', 0.5],
  ['/blog', 0.5],
  ['/careers', 0.5],
  ['/museum', 0.4],
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(([path, priority]) => ({
    url: `${SITE}${path}`,
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority,
  }));
}
