import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { PagedResponse, Student, StudentQuery } from '../models/student';

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private apiUrl = 'http://localhost:5000/api/students';
  private studentsChangedSubject = new Subject<void>();
  studentsChanged$ = this.studentsChangedSubject.asObservable();

  constructor(private http: HttpClient) {}

  getStudents(query: StudentQuery): Observable<PagedResponse<Student>> {
    const pageNumber = Number.isFinite(query.pageNumber) && query.pageNumber > 0 ? query.pageNumber : 1;
    const pageSize = Number.isFinite(query.pageSize) && query.pageSize > 0 ? query.pageSize : 5;
    const sortBy = query.sortBy?.trim() || 'id';
    const sortDirection = query.sortDirection?.toLowerCase() === 'desc' ? 'desc' : 'asc';
    const params = new HttpParams()
      .set('pageNumber', String(pageNumber))
      .set('pageSize', String(pageSize))
      .set('search', query.search?.trim() ?? '')
      .set('department', query.department?.trim() ?? '')
      .set('sortBy', sortBy)
      .set('sortDirection', sortDirection);

    return this.http.get<PagedResponse<Student>>(this.apiUrl, { params });
  }

  getStudent(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.apiUrl}/${id}`);
  }

  addStudent(student: Student): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(this.apiUrl, student);
  }

  updateStudent(id: number, student: Student): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, student);
  }

  deleteStudent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  notifyStudentsChanged(): void {
    this.studentsChangedSubject.next();
  }
}
