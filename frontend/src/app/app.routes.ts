import { Routes } from '@angular/router';
import { signedIn, signedOut } from './auth/auth.guards';
import { discoverySections, missingPage } from './discovery/discovery-sections';

const authPage = () => import('./auth/auth-page').then((module) => module.AuthPage);
const discoveryPage = () =>
  import('./discovery/discovery-page').then((module) => module.DiscoveryPage);

export const routes: Routes = [
  {
    path: '',
    title: 'Discover · Neo4flix',
    pathMatch: 'full',
    loadComponent: () => import('./discovery/home').then((module) => module.Home),
  },
  {
    path: 'browse',
    title: 'Browse movies · Neo4flix',
    canActivate: [signedIn],
    loadComponent: () => import('./movies/browse-page').then((module) => module.BrowsePage),
  },
  {
    path: 'recommendations',
    title: 'Recommendations · Neo4flix',
    canActivate: [signedIn],
    data: { recommendations: true },
    loadComponent: () => import('./movies/browse-page').then((module) => module.BrowsePage),
  },
  ...discoverySections
    .filter((section) => section.path !== 'browse' && section.path !== 'recommendations')
    .map((section) => ({
      path: section.path,
      title: `${section.title} · Neo4flix`,
      data: { content: section },
      loadComponent: discoveryPage,
    })),
  {
    path: 'login',
    title: 'Sign in · Neo4flix',
    canActivate: [signedOut],
    loadComponent: authPage,
  },
  {
    path: 'register',
    title: 'Create an account · Neo4flix',
    data: { registration: true },
    canActivate: [signedOut],
    loadComponent: authPage,
  },
  {
    path: 'account',
    title: 'Your account · Neo4flix',
    canActivate: [signedIn],
    loadComponent: () => import('./account/account').then((module) => module.Account),
  },
  {
    path: '**',
    title: 'Page not found · Neo4flix',
    data: { content: missingPage },
    loadComponent: discoveryPage,
  },
];
