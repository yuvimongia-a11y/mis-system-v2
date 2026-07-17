import { apiClient } from "@/lib/api-client";
import { ApiEnvelope, NotificationItem } from "@/types";

export interface ClaimsSummary {
  totalClaims: number;
  byStatus: Array<{ status: string; count: number; totalAmount: number }>;
  totalReimbursedAmount: number;
}

export interface ApprovalTurnaround {
  avgL1TurnaroundHours: number | null;
  avgL2TurnaroundHours: number | null;
  sampleSizeL1: number;
  sampleSizeL2: number;
}

export interface SpendBreakdown {
  byCategory: Array<{ category: string; totalAmount: number; count: number }>;
  byDepartment: Array<{ department: string; totalAmount: number }>;
  byEmployee: Array<{ name: string; total: number }>;
}

export interface AssetUtilization {
  totalAssets: number;
  byStatus: Array<{ status: string; count: number }>;
  assetsNearingWarrantyExpiry: Array<{ id: string; assetTag: string; makeModel: string; warrantyExpiry: string | null }>;
}

export const reportsApi = {
  async claimsSummary(from?: string, to?: string): Promise<ClaimsSummary> {
    const res = await apiClient.get<ApiEnvelope<ClaimsSummary>>("/api/reports/claims-summary", { params: { from, to } });
    return res.data.data;
  },

  async approvalTurnaround(from?: string, to?: string): Promise<ApprovalTurnaround> {
    const res = await apiClient.get<ApiEnvelope<ApprovalTurnaround>>("/api/reports/approval-turnaround", { params: { from, to } });
    return res.data.data;
  },

  async spendBreakdown(from?: string, to?: string): Promise<SpendBreakdown> {
    const res = await apiClient.get<ApiEnvelope<SpendBreakdown>>("/api/reports/spend-breakdown", { params: { from, to } });
    return res.data.data;
  },

  async assetUtilization(): Promise<AssetUtilization> {
    const res = await apiClient.get<ApiEnvelope<AssetUtilization>>("/api/reports/asset-utilization");
    return res.data.data;
  },

  exportUrl(report: "spend-breakdown" | "asset-per-employee", format: "csv" | "xlsx" | "pdf"): string {
    const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";
    return `${base}/api/reports/${report}?format=${format}`;
  },
};

export const notificationsApi = {
  async list(unreadOnly = false): Promise<NotificationItem[]> {
    const res = await apiClient.get<ApiEnvelope<NotificationItem[]>>("/api/notifications", { params: { unreadOnly } });
    return res.data.data;
  },

  async markRead(id: string): Promise<void> {
    await apiClient.post(`/api/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await apiClient.post("/api/notifications/read-all");
  },
};
