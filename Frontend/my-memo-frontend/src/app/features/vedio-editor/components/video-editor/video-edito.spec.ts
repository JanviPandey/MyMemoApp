import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VideoEdito } from './video-editor';

describe('VideoEdito', () => {
  let component: VideoEdito;
  let fixture: ComponentFixture<VideoEdito>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VideoEdito]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VideoEdito);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
