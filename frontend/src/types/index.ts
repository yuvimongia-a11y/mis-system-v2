export type Role = "EMPLOYEE" | "L1_APPROVER" | "L2_APPROVER" | "FINANCE" | "ADMIN";

export type ClaimStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "PENDING_L1"
  | "PENDING_L2"
  | "APPROVED"
  | "REJECTED"
  | "RETURNED_FOR_CORRECTION"
  | "REIMBURSED"
  | "WITHDRAWN";

export type ApprovalLevel = "L1" | "L2";

export type AssetStatus = "IN_STOCK" | "ISSUED" | "UNDER_MAINTENANCE" | "RETIRED" | "LOST" | "DAMAGED";

export interface Department {
  id: string;
  name: string;
}

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
}

export interface User {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  roles: Role[];
  isActive: boolean;
  departmentId: string | null;
  department?: Department | null;
  l1ApproverId: string | null;
  l1Approver?: UserSummary | null;
  l2ApproverId: string | null;
  l2Approver?: UserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  description: string | null;
  policyLimit: number | null;
  isActive: boolean;
}

export interface Attachment {
  id: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  uploadedAt: string;
}

export interface ExpenseLineItem {
  id: string;
  claimId: string;
  categoryId: string;
  category: ExpenseCategory;
  amount: number;
  dateIncurred: string;
  description: string;
  attachments?: Attachment[];
}

export interface ApprovalActionRecord {
  id: string;
  actionType: string;
  level: ApprovalLevel | null;
  comments: string | null;
  statusBefore: ClaimStatus | null;
  statusAfter: ClaimStatus | null;
  createdAt: string;
  actor: { id: string; fullName: string };
}

export interface ExpenseClaim {
  id: string;
  claimNumber: string;
  employeeId: string;
  employee: { id: string; fullName: string; employeeCode: string; email?: string };
  costCenter: string | null;
  projectCode: string | null;
  status: ClaimStatus;
  totalAmount: number;
  exceedsPolicy: boolean;
  l1ApproverId: string | null;
  l1Approver?: UserSummary | null;
  l2ApproverId: string | null;
  l2Approver?: UserSummary | null;
  submittedAt: string | null;
  reimbursedAt: string | null;
  paymentRef: string | null;
  lineItems: ExpenseLineItem[];
  approvalActions?: ApprovalActionRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface Asset {
  id: string;
  assetTag: string;
  category: string;
  makeModel: string;
  serialNumber: string;
  purchaseDate: string;
  purchaseCost: number;
  warrantyExpiry: string | null;
  condition: string;
  status: AssetStatus;
  assignments?: AssetAssignment[];
  createdAt: string;
}

export interface AssetAssignment {
  id: string;
  assetId: string;
  asset?: Asset;
  employeeId: string;
  employee?: { fullName: string; employeeCode: string };
  issueDate: string;
  issueCondition: string;
  returnDate: string | null;
  returnCondition: string | null;
  isActive: boolean;
}

export interface MaintenanceRecord {
  id: string;
  date: string;
  description: string;
  cost: number | null;
  vendor: string | null;
}

export interface AssetEvent {
  id: string;
  eventType: string;
  details: string | null;
  createdAt: string;
  actor: { fullName: string };
}

export interface AssetHistory extends Asset {
  assignments: AssetAssignment[];
  maintenance: MaintenanceRecord[];
  events: AssetEvent[];
}

export interface SlaConfig {
  id: string;
  level: ApprovalLevel;
  daysToAct: number;
  escalationDays: number;
  escalateToUserId: string | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}
