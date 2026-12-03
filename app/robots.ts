import { MetadataRoute } from 'next';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://seller.negromart.com').replace(/\/+$/, '');

// Everything behind a seller sign-in: the (dashboard) routes, sign-in /
// sign-up steps and the account-only verification pages. Keep this list in
// step with app/(dashboard) when a dashboard section is added.
const PRIVATE = [
  '/about', '/ads', '/billing', '/claims', '/connect', '/coupons', '/dashboard',
  '/flash-sales', '/help', '/imported-orders', '/logout', '/messages', '/notifications',
  '/order-returns', '/orders', '/payment', '/payouts', '/products', '/profile', '/questions',
  '/reviews', '/settings', '/store-analytics', '/subscribe', '/subscription', '/team',
  '/tools', '/working-hours',
  '/auth/', '/register', '/join-team', '/verification', '/not-verified',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
