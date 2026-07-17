import { Badge } from "@/components/ui/badge";

const CLAIM_STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "success" | "warning" | "outline"> = {
  DRAFT: "outline",
  SUBMITTED: "secondary",
  PENDING_L1: "warning",
  PENDING_L2: "warning",
  APPROVED: "success",
  REJECTED: "destructive",
  RETURNED_FOR_CORRECTION: "destructive",
  REIMBURSED: "success",
  WITHDRAWN: "outline",
  IN_STOCK: "success",
  ISSUED: "secondary",
  UNDER_MAINTENANCE: "warning",
  RETIRED: "outline",
  LOST: "destructive",
  DAMAGED: "destructive",
};

export function StatusBadge({ status }: { status: string }): React.JSX.Element {
  const variant = CLAIM_STATUS_VARIANT[status] ?? "outline";
  return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>;
}
