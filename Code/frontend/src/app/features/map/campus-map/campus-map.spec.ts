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

});

