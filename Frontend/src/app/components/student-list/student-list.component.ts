import { CommonModule } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { ApiErrorResponse, PagedResponse, Student, StudentQuery } from '../../models/student';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { NotificationService } from '../../services/notification.service';
import { StudentService } from '../../services/student.service';

interface SelectOption {
  value: string | number;
  label: string;
}

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatTableModule,
    MatProgressBarModule,
    MatIconModule,
    MatDialogModule
  ],
  templateUrl: './student-list.component.html'
})
export class StudentListComponent implements OnInit, OnDestroy {
  readonly displayedColumns = ['id', 'name', 'department', 'email', 'phone', 'actions'];
  readonly pageSizeOptions: SelectOption[] = [
    { value: 5, label: '5 per page' },
    { value: 10, label: '10 per page' },
    { value: 20, label: '20 per page' }
  ];
  readonly sortByOptions: SelectOption[] = [
    { value: 'id', label: 'Student ID' },
    { value: 'name', label: 'Name' },
    { value: 'department', label: 'Department' },
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Phone' }
  ];
  readonly sortDirectionOptions: SelectOption[] = [
    { value: 'asc', label: 'Ascending' },
    { value: 'desc', label: 'Descending' }
  ];

  students: Student[] = [];
  loading = false;
  errorMessage = '';
  isMobileView = false;

  query: StudentQuery = {
    pageNumber: 1,
    pageSize: 5,
    search: '',
    department: '',
    sortBy: 'id',
    sortDirection: 'asc'
  };

  totalCount = 0;
  totalPages = 0;

  private studentsChangedSubscription?: Subscription;
  private routerSubscription?: Subscription;
  private breakpointSubscription?: Subscription;

  constructor(
    private studentService: StudentService,
    private notificationService: NotificationService,
    private router: Router,
    private breakpointObserver: BreakpointObserver,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.breakpointSubscription = this.breakpointObserver
      .observe('(max-width: 959.98px)')
      .subscribe((result) => {
        this.isMobileView = result.matches;
      });

    this.loadStudents();
    this.studentsChangedSubscription = this.studentService.studentsChanged$.subscribe(() => {
      this.loadStudents();
    });
    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        if (event.urlAfterRedirects === '/students') {
          this.loadStudents();
        }
      });
  }

  ngOnDestroy(): void {
    this.studentsChangedSubscription?.unsubscribe();
    this.routerSubscription?.unsubscribe();
    this.breakpointSubscription?.unsubscribe();
  }

  loadStudents(): void {
    this.loading = true;
    this.errorMessage = '';
    this.query.pageNumber = Number.isFinite(this.query.pageNumber) && this.query.pageNumber > 0 ? this.query.pageNumber : 1;
    this.query.pageSize = Number.isFinite(this.query.pageSize) && this.query.pageSize > 0 ? this.query.pageSize : 5;
    this.studentService.getStudents(this.query).subscribe({
      next: (response: PagedResponse<Student>) => {
        this.students = response.items;
        this.totalCount = response.totalCount;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (error) => {
        const apiError = error.error as ApiErrorResponse | undefined;
        const validationDetails = apiError?.errors
          ? Object.values(apiError.errors).flat().join(' ')
          : '';
        console.error('Failed to load students', error);
        this.errorMessage = apiError?.message
          ? `${apiError.message}${validationDetails ? ` ${validationDetails}` : ''}`
          : 'Failed to load students. Check that the backend is running and browser access to the API is allowed.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.query.pageNumber = 1;
    this.loadStudents();
  }

  clearFilters(): void {
    this.query.search = '';
    this.query.department = '';
    this.query.pageSize = 5;
    this.query.sortBy = 'id';
    this.query.sortDirection = 'asc';
    this.query.pageNumber = 1;
    this.loadStudents();
  }

  changeSort(column: string): void {
    if (this.query.sortBy === column) {
      this.query.sortDirection = this.query.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.query.sortBy = column;
      this.query.sortDirection = 'asc';
    }
    this.loadStudents();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.query.pageNumber = page;
    this.loadStudents();
  }

  changePageSize(): void {
    this.query.pageNumber = 1;
    this.loadStudents();
  }

  getSortIcon(column: string): string {
    if (this.query.sortBy !== column) {
      return 'swap_vert';
    }

    return this.query.sortDirection === 'asc' ? 'arrow_upward' : 'arrow_downward';
  }

  trackByStudentId(_: number, student: Student): number | string {
    return student.id ?? `${student.email}-${student.name}`;
  }

  deleteStudent(id?: number, studentName?: string): void {
    if (!id) return;

    this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        eyebrow: 'Delete Record',
        title: 'Delete student record?',
        message: `${studentName ?? 'This student'} will be removed from the list. This action cannot be undone.`,
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel'
      }
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      this.studentService.deleteStudent(id).subscribe({
        next: () => {
          this.notificationService.success('Student deleted successfully.');
          this.studentService.notifyStudentsChanged();
        },
        error: (error) => {
          const apiError = error.error as ApiErrorResponse | undefined;
          console.error('Failed to delete student', error);
          this.notificationService.error(apiError?.message ?? 'Failed to delete student.');
        }
      });
    });
  }
}
