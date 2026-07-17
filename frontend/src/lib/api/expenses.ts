import { apiClient } from "@/lib/api-client";
import { ApiEnvelope, ApprovalLevel, ClaimStatus, ExpenseCategory, ExpenseClaim, PaginatedResult, SlaConfig } from "@/types";

export interface LineItemInput {
  categoryId: string;
  amount: number;
  dateIncurred: string;
  description: string;
}

export interface CreateClaimInput {
  costCenter?: string;
  projectCode?: string;
  lineItems: LineItemInput[];
  submit?: boolean;
}

export interface ClaimListParams {
  status?: ClaimStatus;
  from?: string;
  to?: string;
  categoryId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface OrgWideClaimListParams extends ClaimListParams {
  approverId?: string;
  departmentId?: string;
  minAmount?: number;
  maxAmount?: number;
}

export const expensesApi = {
  async create(data: CreateClaimInput): Promise<ExpenseClaim> {
    const res = await apiClient.post<ApiEnvelope<ExpenseClaim>>("/api/expenses", data);
    return res.data.data;
  },

  async getById(id: string): Promise<ExpenseClaim> {
    const res = await apiClient.get<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}`);
    return res.data.data;
  },

  async edit(id: string, data: Partial<CreateClaimInput>): Promise<ExpenseClaim> {
    const res = await apiClient.patch<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}`, data);
    return res.data.data;
  },

  async submit(id: string): Promise<ExpenseClaim> {
    const res = await apiClient.post<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}/submit`);
    return res.data.data;
  },

  async withdraw(id: string): Promise<ExpenseClaim> {
    const res = await apiClient.post<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}/withdraw`);
    return res.data.data;
  },

  async myClaims(params: ClaimListParams): Promise<PaginatedResult<ExpenseClaim>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<ExpenseClaim>>>("/api/expenses/mine", { params });
    return res.data.data;
  },

  async orgWide(params: OrgWideClaimListParams): Promise<PaginatedResult<ExpenseClaim>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<ExpenseClaim>>>("/api/expenses/org-wide", { params });
    return res.data.data;
  },

  async pendingForMe(level: ApprovalLevel, params: ClaimListParams): Promise<PaginatedResult<ExpenseClaim>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<ExpenseClaim>>>("/api/expenses/pending-approval", {
      params: { ...params, level },
    });
    return res.data.data;
  },

  async uploadAttachment(claimId: string, lineItemId: string, file: File): Promise<void> {
    const formData = new FormData();
    formData.append("file", file);
    await apiClient.post(`/api/expenses/${claimId}/line-items/${lineItemId}/attachments`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  async l1Action(id: string, action: "APPROVE" | "REJECT" | "RETURN_FOR_CORRECTION", comments?: string): Promise<ExpenseClaim> {
    const res = await apiClient.post<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}/l1-action`, { action, comments });
    return res.data.data;
  },

  async l2Action(id: string, action: "APPROVE" | "REJECT" | "RETURN_FOR_CORRECTION", comments?: string): Promise<ExpenseClaim> {
    const res = await apiClient.post<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}/l2-action`, { action, comments });
    return res.data.data;
  },

  async reassign(id: string, level: ApprovalLevel, newApproverId: string): Promise<ExpenseClaim> {
    const res = await apiClient.post<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}/reassign`, { level, newApproverId });
    return res.data.data;
  },

  async markReimbursed(id: string, paymentRef?: string): Promise<ExpenseClaim> {
    const res = await apiClient.post<ApiEnvelope<ExpenseClaim>>(`/api/expenses/${id}/reimburse`, { paymentRef });
    return res.data.data;
  },

  async listCategories(): Promise<ExpenseCategory[]> {
    const res = await apiClient.get<ApiEnvelope<ExpenseCategory[]>>("/api/expenses/categories");
    return res.data.data;
  },

  async createCategory(data: { name: string; description?: string; policyLimit?: number }): Promise<ExpenseCategory> {
    const res = await apiClient.post<ApiEnvelope<ExpenseCategory>>("/api/expenses/categories", data);
    return res.data.data;
  },

  async updateCategory(id: string, data: Partial<{ name: string; description: string; policyLimit: number | null; isActive: boolean }>): Promise<ExpenseCategory> {
    const res = await apiClient.patch<ApiEnvelope<ExpenseCategory>>(`/api/expenses/categories/${id}`, data);
    return res.data.data;
  },

  async listSlaConfigs(): Promise<SlaConfig[]> {
    const res = await apiClient.get<ApiEnvelope<SlaConfig[]>>("/api/expenses/sla-configs");
    return res.data.data;
  },

  async upsertSlaConfig(data: { level: ApprovalLevel; daysToAct: number; escalationDays: number; escalateToUserId?: string }): Promise<SlaConfig> {
    const res = await apiClient.post<ApiEnvelope<SlaConfig>>("/api/expenses/sla-configs", data);
    return res.data.data;
  },
};
