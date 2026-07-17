import { apiClient } from "@/lib/api-client";
import { ApiEnvelope, User } from "@/types";

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const authApi = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await apiClient.post<ApiEnvelope<LoginResponse>>("/api/auth/login", { email, password });
    return res.data.data;
  },

  async me(): Promise<{ sub: string; email: string; roles: string[] }> {
    const res = await apiClient.get<ApiEnvelope<{ sub: string; email: string; roles: string[] }>>("/api/auth/me");
    return res.data.data;
  },

  async logout(refreshToken: string): Promise<void> {
    await apiClient.post("/api/auth/logout", { refreshToken });
  },

  async register(data: {
    employeeCode: string;
    fullName: string;
    email: string;
    password: string;
    roles?: string[];
    departmentId?: string;
    l1ApproverId?: string;
    l2ApproverId?: string;
  }): Promise<User> {
    const res = await apiClient.post<ApiEnvelope<User>>("/api/auth/register", data);
    return res.data.data;
  },
};
