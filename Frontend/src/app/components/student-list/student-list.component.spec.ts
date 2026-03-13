import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { importProvidersFrom } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { StudentListComponent } from './student-list.component';
import { PagedResponse, Student } from '../../models/student';
import { NotificationService } from '../../services/notification.service';
import { StudentService } from '../../services/student.service';

class BreakpointObserverStub {
  private readonly subject = new BehaviorSubject<BreakpointState>({
    matches: false,
    breakpoints: {}
  });

  observe(): BehaviorSubject<BreakpointState> {
    return this.subject;
  }

  setMatches(matches: boolean): void {
    this.subject.next({
      matches,
      breakpoints: {
        '(max-width: 959.98px)': matches
      }
    });
  }
}

describe('StudentListComponent', () => {
  const studentResponse: PagedResponse<Student> = {
    items: [
      {
        id: 1,
        name: 'Ada Lovelace',
        department: 'CSE',
        email: 'ada@example.com',
        phone: '9876543210'
      }
    ],
    pageNumber: 1,
    pageSize: 5,
    totalCount: 1,
    totalPages: 1
  };

  let breakpointObserver: BreakpointObserverStub;
  let studentsChanged$: Subject<void>;
  let studentService: jasmine.SpyObj<StudentService> & { studentsChanged$: Subject<void> };
  let dialog: jasmine.SpyObj<MatDialog>;

  beforeEach(async () => {
    spyOn(console, 'error');
    breakpointObserver = new BreakpointObserverStub();
    studentsChanged$ = new Subject<void>();
    studentService = jasmine.createSpyObj<StudentService>('StudentService', ['getStudents', 'deleteStudent', 'notifyStudentsChanged']) as jasmine.SpyObj<StudentService> & { studentsChanged$: Subject<void> };
    studentService.studentsChanged$ = studentsChanged$;
    studentService.getStudents.and.returnValue(of(studentResponse));
    studentService.deleteStudent.and.returnValue(of(void 0));

    dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue({
      afterClosed: () => of(true)
    } as never);

    TestBed.configureTestingModule({
      imports: [StudentListComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(NoopAnimationsModule),
        { provide: BreakpointObserver, useValue: breakpointObserver },
        { provide: StudentService, useValue: studentService },
        {
          provide: NotificationService,
          useValue: jasmine.createSpyObj<NotificationService>('NotificationService', ['success', 'error'])
        }
      ]
    });

    TestBed.overrideProvider(MatDialog, { useValue: dialog });

    await TestBed.compileComponents();
  });

  it('renders the desktop table view by default', () => {
    breakpointObserver.setMatches(false);
    const fixture = TestBed.createComponent(StudentListComponent);

    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.students-table')).not.toBeNull();
    expect(element.textContent).toContain('Ada Lovelace');
  });

  it('renders stacked cards on mobile breakpoints', () => {
    breakpointObserver.setMatches(true);
    const fixture = TestBed.createComponent(StudentListComponent);

    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.student-card')).not.toBeNull();
    expect(element.querySelector('.students-table')).toBeNull();
  });

  it('opens a confirmation dialog before deleting a student', () => {
    const fixture = TestBed.createComponent(StudentListComponent);
    const component = fixture.componentInstance;

    fixture.detectChanges();
    component.deleteStudent(1, 'Ada Lovelace');

    expect(dialog.open).toHaveBeenCalled();
    expect(studentService.deleteStudent).toHaveBeenCalledWith(1);
  });
});
