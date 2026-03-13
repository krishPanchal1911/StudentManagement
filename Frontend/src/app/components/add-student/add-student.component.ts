import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router, RouterLink } from '@angular/router';
import { ApiErrorResponse, Student } from '../../models/student';
import { NotificationService } from '../../services/notification.service';
import { StudentService } from '../../services/student.service';

@Component({
  selector: 'app-add-student',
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
  templateUrl: './add-student.component.html'
})
export class AddStudentComponent {
  student: Student = { name: '', department: '', email: '', phone: '' };
  readonly phonePattern = '^[6-9][0-9]{9}$';
  isSubmitting = false;
  errorMessage = '';

  constructor(
    private studentService: StudentService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  sanitizePhone(): void {
    this.student.phone = this.student.phone.replace(/\D/g, '').slice(0, 10);
  }

  save(): void {
    this.isSubmitting = true;
    this.errorMessage = '';
    this.sanitizePhone();
    this.studentService.addStudent(this.student).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.notificationService.success('Student added successfully.');
        this.studentService.notifyStudentsChanged();
        this.router.navigate(['/students']);
      },
      error: (error) => {
        const apiError = error.error as ApiErrorResponse | undefined;
        this.isSubmitting = false;
        console.error('Failed to add student', error);
        this.errorMessage = apiError?.message ?? 'The student record could not be saved. Check that the API is running and the backend can reach PostgreSQL.';
      }
    });
  }
}
