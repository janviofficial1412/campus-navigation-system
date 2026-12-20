import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { App } from './app';
import { CampusMapRendererService } from './core/services/campus-map-renderer.service';

describe('App', () => {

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
      imports: [App],
      providers: [
        {
          provide: CampusMapRendererService,
          useValue: rendererMock
        }
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

});
