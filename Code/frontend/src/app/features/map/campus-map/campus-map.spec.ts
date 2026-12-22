import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { CampusMapComponent } from './campus-map';
import { CampusMapRendererService } from '../../../core/services/campus-map-renderer.service';

describe('CampusMapComponent', () => {

  let component: CampusMapComponent;
  let fixture: ComponentFixture<CampusMapComponent>;

  const mapMock = {
    on: vi.fn()
  };

  const rendererMock = {
    initialize: vi.fn().mockReturnValue(mapMock),
    addCampusMarkers: vi.fn(),
    destroy: vi.fn()
  };

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [CampusMapComponent],
      providers: [
        {
          provide: CampusMapRendererService,
          useValue: rendererMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CampusMapComponent);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle the collapsible route panel open and closed', () => {
    const details = fixture.nativeElement.querySelector('details.route-panel-container') as HTMLDetailsElement;
    const summary = details.querySelector('summary.panel-toggle-button') as HTMLElement;

    expect(details).toBeTruthy();
    expect(details.open).toBe(true);

    summary.click();
    fixture.detectChanges();
    expect(details.open).toBe(false);

    summary.click();
    fixture.detectChanges();
    expect(details.open).toBe(true);
  });

  it('should render the arrival banner inside the route panel when arrived', () => {
    component.destination = 'Library';
    component.hasArrived = true;
    fixture.debugElement.injector.get(ChangeDetectorRef).detectChanges();

    const banner = fixture.nativeElement.querySelector('.route-panel .arrival-banner');
    expect(banner).toBeTruthy();
    expect(banner.textContent).toContain('Library');
  });

  it('should render source, destination, swap, find route, and theme toggle controls', () => {
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('#source')).toBeTruthy();
    expect(root.querySelector('#destination')).toBeTruthy();
    expect(root.querySelector('.swap-button')).toBeTruthy();
    expect(root.querySelector('.find-route-button')).toBeTruthy();
    expect(root.querySelector('#map-theme-toggle')).toBeTruthy();
    expect(root.querySelector('#campus-map')).toBeTruthy();
  });

  it('should render turn instruction details and next instruction when active', () => {
    component.instructionState = {
      current: {
        type: 'left',
        junctionId: 'J6',
        distanceFromStart: 40,
        text: 'Turn left'
      },
      next: {
        type: 'right',
        junctionId: 'J7',
        distanceFromStart: 95,
        text: 'Turn right'
      },
      distanceToTurn: 25
    };
    fixture.debugElement.injector.get(ChangeDetectorRef).detectChanges();

    const card = fixture.nativeElement.querySelector('.route-panel .navigation-instruction');
    expect(card).toBeTruthy();
    expect(card.textContent).toContain('Turn left');
    expect(card.textContent).toContain('In 25 m');
    expect(card.textContent).toContain('Turn right');
  });

});

