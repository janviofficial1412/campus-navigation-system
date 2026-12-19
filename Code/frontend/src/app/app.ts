import { Component } from '@angular/core';
import { CampusMapComponent } from './features/map/campus-map/campus-map';

@Component({
  selector: 'app-root',
  imports: [CampusMapComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {}
