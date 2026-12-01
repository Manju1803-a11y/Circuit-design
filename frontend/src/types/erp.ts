export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  roleId: number;
  roleName: string;
  roleSlug: string;
  customerId: number | null;
  department: string | null;
  permissions: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  total?: number;
  summary?: Record<string, unknown>;
}
