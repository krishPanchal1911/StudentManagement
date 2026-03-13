import { convertToParamMap } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { importProvidersFrom } from '@angular/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { EditStudentComponent } from './edit-student.component';
import { NotificationService } from '../../services/notification.service';
import { StudentService } from '../../services/student.service';

describe('EditStudentComponent', () => {
  const loadedStudent = {
    id: 1,
    name: 'Ada Lovelace',
    department: 'CSE',
    email: 'ada@example.com',
    phone: '9876543210'
  };

  const studentService = jasmine.createSpyObj<StudentService>('StudentService', ['getStudent', 'updateStudent', 'notifyStudentsChanged']);
  const notificationService = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);

  beforeEach(async () => {
    spyOn(console, 'error');
    studentService.getStudent.calls.reset();
    studentService.updateStudent.calls.reset();
    studentService.notifyStudentsChanged.calls.reset();
    notificationService.success.calls.reset();

    await TestBed.configureTestingModule({
      imports: [EditStudentComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(NoopAnimationsModule),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: '1' }))
          }
        },
        { provide: StudentService, useValue: studentService },
        { provide: NotificationService, useValue: notificationService }
      ]
    }).compileComponents();
  });

  it('loads the student record on init', async () => {
    studentService.getStudent.and.returnValue(of(loadedStudent));

    const fixture = TestBed.createComponent(EditStudentComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const nameInput = fixture.nativeElement.querySelector('input[name="name"]') as HTMLInputElement;
    expect(studentService.getStudent).toHaveBeenCalledWith(1);
    expect(component.student.name).toBe('Ada Lovelace');
    expect(nameInput.value).toBe('Ada Lovelace');
  });

  it('shows an inline error when updating fails', () => {
    studentService.getStudent.and.returnValue(of(loadedStudent));
    studentService.updateStudent.and.returnValue(throwError(() => ({
      error: { message: 'Could not update record.' }
    })));

    const fixture = TestBed.createComponent(EditStudentComponent);
    const component = fixture.componentInstance;

    fixture.detectChanges();
    component.update();
    fixture.detectChanges();

    expect(component.submitErrorMessage).toBe('Could not update record.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Could not update record.');
  });
});
