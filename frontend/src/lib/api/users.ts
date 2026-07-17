import { apiClient } from "@/lib/api-client";
import { ApiEnvelope, Department, PaginatedResult, User } from "@/types";

export interface UserListParams {
  search?: string;
  role?: string;
  departmentId?: string;
  page?: number;
  pageSize?: number;
}

export const usersApi = {
  async list(params: UserListParams): Promise<PaginatedResult<User>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<User>>>("/api/users", { params });
    return res.data.data;
  },

  async getById(id: string): Promise<User> {
    const res = await apiClient.get<ApiEnvelope<User>>(`/api/users/${id}`);
    return res.data.data;
  },

  async update(id: string, data: Partial<Pick<User, "fullName" | "roles" | "isActive">> & {
    departmentId?: string | null;
    l1ApproverId?: string | null;
    l2ApproverId?: string | null;
  }): Promise<User> {
    const res = await apiClient.patch<ApiEnvelope<User>>(`/api/users/${id}`, data);
    return res.data.data;
  },

  async resetPassword(id: string, newPassword: string): Promise<void> {
    await apiClient.post(`/api/users/${id}/reset-password`, { newPassword });
  },

  async deactivate(id: string): Promise<void> {
    await apiClient.post(`/api/users/${id}/deactivate`);
  },

  async listDepartments(): Promise<Department[]> {
    const res = await apiClient.get<ApiEnvelope<Department[]>>("/api/users/departments");
    return res.data.data;
  },

  async createDepartment(name: string): Promise<Department> {
    const res = await apiClient.post<ApiEnvelope<Department>>("/api/users/departments", { name });
    return res.data.data;
  },
};
