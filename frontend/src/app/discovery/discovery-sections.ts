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
    summary: 'Search and filter the movie catalog.',
    description: 'Browse the full movie catalog and discover your next favorite film.',
    icon: 'search',
  },
  {
    path: 'recommendations',
    navLabel: 'Recommendations',
    title: 'Recommendations',
    summary: 'Personalized picks based on your ratings.',
    description: 'Discover movies that viewers with similar tastes have rated highly.',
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
