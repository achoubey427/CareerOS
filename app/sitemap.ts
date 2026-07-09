import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://careeros.ai';
  const routes = [
    '',
    '/login',
    '/signup',
    '/dashboard',
    '/profile',
    '/resume/optimize',
    '/optimized-resume',
    '/job-match',
    '/roadmap',
    '/interview',
    '/interview/history',
    '/interview/session',
    '/applications',
    '/copilot',
    '/analytics',
    '/analysis',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : route === '/dashboard' ? 0.8 : 0.5,
  }));
}
