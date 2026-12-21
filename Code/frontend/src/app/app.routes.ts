import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/map/campus-map/campus-map')
        .then(m => m.CampusMapComponent)
  }
];
