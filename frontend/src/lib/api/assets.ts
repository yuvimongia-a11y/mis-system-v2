import { apiClient } from "@/lib/api-client";
import { ApiEnvelope, Asset, AssetAssignment, AssetHistory, AssetStatus, PaginatedResult } from "@/types";

export interface RegisterAssetInput {
  category: string;
  makeModel: string;
  serialNumber: string;
  purchaseDate: string;
  purchaseCost: number;
  warrantyExpiry?: string;
  condition?: string;
}

export interface AssetListParams {
  category?: string;
  status?: AssetStatus;
  employeeId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export const assetsApi = {
  async register(data: RegisterAssetInput): Promise<Asset> {
    const res = await apiClient.post<ApiEnvelope<Asset>>("/api/assets", data);
    return res.data.data;
  },

  async search(params: AssetListParams): Promise<PaginatedResult<Asset>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<Asset>>>("/api/assets", { params });
    return res.data.data;
  },

  async myAssets(): Promise<AssetAssignment[]> {
    const res = await apiClient.get<ApiEnvelope<AssetAssignment[]>>("/api/assets/mine");
    return res.data.data;
  },

  async history(id: string): Promise<AssetHistory> {
    const res = await apiClient.get<ApiEnvelope<AssetHistory>>(`/api/assets/${id}/history`);
    return res.data.data;
  },

  async issue(id: string, employeeId: string, issueCondition: string): Promise<AssetAssignment> {
    const res = await apiClient.post<ApiEnvelope<AssetAssignment>>(`/api/assets/${id}/issue`, { employeeId, issueCondition });
    return res.data.data;
  },

  async returnAsset(id: string, returnCondition: string): Promise<Asset> {
    const res = await apiClient.post<ApiEnvelope<Asset>>(`/api/assets/${id}/return`, { returnCondition });
    return res.data.data;
  },

  async transfer(id: string, toEmployeeId: string, condition: string): Promise<AssetAssignment> {
    const res = await apiClient.post<ApiEnvelope<AssetAssignment>>(`/api/assets/${id}/transfer`, { toEmployeeId, condition });
    return res.data.data;
  },

  async logMaintenance(id: string, data: { description: string; cost?: number; vendor?: string; date?: string }): Promise<void> {
    await apiClient.post(`/api/assets/${id}/maintenance`, data);
  },

  async setUnderMaintenance(id: string): Promise<Asset> {
    const res = await apiClient.post<ApiEnvelope<Asset>>(`/api/assets/${id}/under-maintenance`);
    return res.data.data;
  },

  async retire(id: string, reason: string): Promise<Asset> {
    const res = await apiClient.post<ApiEnvelope<Asset>>(`/api/assets/${id}/retire`, { reason });
    return res.data.data;
  },

  async reportLostDamaged(id: string, type: "LOST" | "DAMAGED", details: string): Promise<Asset> {
    const res = await apiClient.post<ApiEnvelope<Asset>>(`/api/assets/${id}/lost-damaged`, { type, details });
    return res.data.data;
  },

  handoverDocumentUrl(id: string, type: "ISSUE" | "RETURN" = "ISSUE"): string {
    const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";
    return `${base}/api/assets/${id}/handover-document?type=${type}`;
  },
};
