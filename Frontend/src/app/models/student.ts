export interface Student {
  id?: number;
  name: string;
  department: string;
  email: string;
  phone: string;
}

export interface StudentQuery {
  pageNumber: number;
  pageSize: number;
  search: string;
  department: string;
  sortBy: string;
  sortDirection: string;
}

export interface PagedResponse<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiErrorResponse {
  message: string;
  errors?: Record<string, string[]>;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  expiresAt: string;
}
