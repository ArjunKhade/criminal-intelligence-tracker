import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Store } from './core/store';
const authGuard: CanActivateFn = () => inject(Store).valid() || inject(Router).parseUrl('/login');
const roleGuard: CanActivateFn = (r) =>
  inject(Store).can(r.data['action']) || inject(Router).parseUrl('/dashboard');
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [() => !inject(Store).valid() || inject(Router).parseUrl('/dashboard')],
    loadComponent: () => import('./features/login').then((m) => m.Login),
  },
  {
    path: '',
    loadComponent: () => import('./shell').then((m) => m.Shell),
    canActivate: [authGuard],
    canActivateChild: [authGuard, roleGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        data: { action: 'dashboard' },
        loadComponent: () => import('./features/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'alerts',
        data: { action: 'alerts' },
        loadComponent: () => import('./features/alerts-page').then((m) => m.AlertsPage),
      },
      {
        path: 'criminals',
        data: { action: 'criminals' },
        loadComponent: () => import('./features/registry').then((m) => m.Registry),
      },
      {
        path: 'criminals/:id',
        data: { action: 'criminals' },
        loadComponent: () => import('./features/dossier').then((m) => m.Dossier),
      },
      {
        path: 'sightings',
        data: { action: 'sightings' },
        loadComponent: () => import('./features/sightings').then((m) => m.Sightings),
      },
      {
        path: 'map',
        data: { action: 'map' },
        loadComponent: () => import('./features/map').then((m) => m.TacticalMap),
      },
      {
        path: 'geofences',
        data: { action: 'geofences' },
        loadComponent: () => import('./features/geofences').then((m) => m.Geofences),
      },
      {
        path: 'analytics',
        data: { action: 'analytics' },
        loadComponent: () => import('./features/analytics').then((m) => m.Analytics),
      },
      {
        path: 'cases',
        data: { action: 'cases' },
        loadComponent: () => import('./features/governance').then((m) => m.Governance),
      },
      {
        path: 'approvals',
        data: { action: 'approvals' },
        loadComponent: () => import('./features/governance').then((m) => m.Governance),
      },
      {
        path: 'audit-log',
        data: { action: 'audit-log' },
        loadComponent: () => import('./features/governance').then((m) => m.Governance),
      },
      {
        path: 'admin/users',
        data: { action: 'admin/users' },
        loadComponent: () => import('./features/governance').then((m) => m.Governance),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
