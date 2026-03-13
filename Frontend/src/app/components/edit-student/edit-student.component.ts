import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { ApiErrorResponse, Student } from '../../models/student';
import { NotificationService } from '../../services/notification.service';
import { StudentService } from '../../services/student.service';

@Component({
  selector: 'app-edit-student',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './edit-student.component.html'
})
export class EditStudentComponent implements OnInit, OnDestroy {
  student: Student = { name: '', department: '', email: '', phone: '' };
  id = 0;
  loading = true;
  errorMessage = '';
  readonly phonePattern = '^[6-9][0-9]{9}$';
  isSubmitting = false;
  submitErrorMessage = '';
  private routeSubscription?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private studentService: StudentService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  sanitizePhone(): void {
    this.student.phone = this.student.phone.replace(/\D/g, '').slice(0, 10);
  }

  ngOnInit(): void {
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      this.id = Number(params.get('id'));
      this.loadStudent();
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  private loadStudent(): void {
    this.loading = true;
    this.errorMessage = '';
    this.submitErrorMessage = '';
    this.student = { name: '', department: '', email: '', phone: '' };

    if (!this.id) {
      this.loading = false;
      this.errorMessage = 'Invalid student id.';
      return;
    }

    this.studentService.getStudent(this.id)
      .pipe(finalize(() => {
        this.loading = false;
      }))
      .subscribe({
        next: (data) => {
          this.student = data;
          this.sanitizePhone();
        },
        error: (error) => {
          console.error('Failed to load student', error);
          this.errorMessage = 'Student not found or could not be loaded.';
        }
      });
  }

  update(): void {
    if (this.loading || this.errorMessage) return;

    this.isSubmitting = true;
    this.submitErrorMessage = '';
    this.sanitizePhone();
    this.studentService.updateStudent(this.id, this.student).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.notificationService.success('Student updated successfully.');
        this.studentService.notifyStudentsChanged();
        this.router.navigate(['/students']);
      },
      error: (error) => {
        const apiError = error.error as ApiErrorResponse | undefined;
        this.isSubmitting = false;
        console.error('Failed to update student', error);
        this.submitErrorMessage = apiError?.message ?? 'The changes could not be saved. Check that the API is running and the backend can reach PostgreSQL.';
      }
    });
  }

  retry(): void {
    this.loadStudent();
  }
}
