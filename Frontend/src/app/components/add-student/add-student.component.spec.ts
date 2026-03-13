import { TestBed } from '@angular/core/testing';
import { importProvidersFrom } from '@angular/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { throwError } from 'rxjs';
import { AddStudentComponent } from './add-student.component';
import { NotificationService } from '../../services/notification.service';
import { StudentService } from '../../services/student.service';

describe('AddStudentComponent', () => {
  const studentService = jasmine.createSpyObj<StudentService>('StudentService', ['addStudent', 'notifyStudentsChanged']);
  const notificationService = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);

  beforeEach(async () => {
    spyOn(console, 'error');
    studentService.addStudent.calls.reset();
    studentService.notifyStudentsChanged.calls.reset();
    notificationService.success.calls.reset();

    await TestBed.configureTestingModule({
      imports: [AddStudentComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(NoopAnimationsModule),
        { provide: StudentService, useValue: studentService },
        { provide: NotificationService, useValue: notificationService }
      ]
    }).compileComponents();
  });

  it('sanitizes phone input to 10 digits', () => {
    const fixture = TestBed.createComponent(AddStudentComponent);
    const component = fixture.componentInstance;

    component.student.phone = '98-7654-3210abc';
    component.sanitizePhone();

    expect(component.student.phone).toBe('9876543210');
  });

  it('shows an inline error when saving fails', () => {
    studentService.addStudent.and.returnValue(throwError(() => ({
      error: { message: 'Unable to save record.' }
    })));

    const fixture = TestBed.createComponent(AddStudentComponent);
    const component = fixture.componentInstance;
    component.student = {
      name: 'Ada Lovelace',
      department: 'CSE',
      email: 'ada@example.com',
      phone: '9876543210'
    };

    component.save();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('Unable to save record.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Unable to save record.');
  });
});
