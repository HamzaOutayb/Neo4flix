import type { IconName } from '../shared/icon';

export interface DiscoveryPageContent {
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
}

interface DiscoverySection extends DiscoveryPageContent {
  readonly path: string;
  readonly navLabel: string;
  readonly summary: string;
}

export const discoverySections = [
  {
    path: 'browse',
    navLabel: 'Browse',
    title: 'Browse movies',
    summary: 'The film catalog is in development.',
    description:
      'Movie browsing, search, and film details are unavailable while the catalog is in development.',
    icon: 'search',
  },
  {
    path: 'recommendations',
    navLabel: 'Recommendations',
    title: 'Recommendations',
    summary: 'Personalized picks are unavailable.',
    description: 'Personalized movie recommendations are still in development.',
    icon: 'sparkles',
  },
  {
    path: 'watchlist',
    navLabel: 'Watchlist',
    title: 'Watchlist',
    summary: 'Saving films is unavailable.',
    description: 'You’ll be able to save movies here when the watchlist is available.',
    icon: 'bookmark',
  },
] as const satisfies readonly DiscoverySection[];

export const missingPage: DiscoveryPageContent = {
  title: 'Page not found',
  description: 'This address may have changed. Head back to Discover to find your way.',
  icon: 'film',
};
