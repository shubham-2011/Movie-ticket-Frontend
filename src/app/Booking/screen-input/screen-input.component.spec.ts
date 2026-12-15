import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ScreenService } from '../../services/screen.service';
import { TheaterService } from '../../services/theater.service';
import { ScreenInputComponent } from './screen-input.component';

describe('ScreenInputComponent', () => {
  let component: ScreenInputComponent;
  let fixture: ComponentFixture<ScreenInputComponent>;

  beforeEach(async () => {
    const screenService = jasmine.createSpyObj<ScreenService>(
      'ScreenService',
      ['getAll', 'create', 'update', 'delete']
    );
    const theaterService = jasmine.createSpyObj<TheaterService>('TheaterService', ['getAll']);
    screenService.getAll.and.returnValue(of([]));
    theaterService.getAll.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [ScreenInputComponent],
      providers: [
        { provide: ScreenService, useValue: screenService },
        { provide: TheaterService, useValue: theaterService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ScreenInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
