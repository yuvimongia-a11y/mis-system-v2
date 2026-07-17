"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Upload, Check, X, RotateCcw, Send, Ban } from "lucide-react";
import { expensesApi } from "@/lib/api/expenses";
import { extractErrorMessage } from "@/lib/api-client";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/layout/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

export default function ClaimDetailPage(): React.JSX.Element {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, hasRole } = useAuth();
  const [actionDialog, setActionDialog] = useState<{ level: "L1" | "L2"; action: "APPROVE" | "REJECT" | "RETURN_FOR_CORRECTION" } | null>(null);
  const [comments, setComments] = useState("");
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);

  const claimQuery = useQuery({
    queryKey: ["claim", params.id],
    queryFn: () => expensesApi.getById(params.id),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["claim", params.id] });

  const submitMutation = useMutation({
    mutationFn: () => expensesApi.submit(params.id),
    onSuccess: () => {
      toast.success("Claim submitted");
      invalidate();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const withdrawMutation = useMutation({
    mutationFn: () => expensesApi.withdraw(params.id),
    onSuccess: () => {
      toast.success("Claim withdrawn");
      invalidate();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const actionMutation = useMutation({
    mutationFn: (vars: { level: "L1" | "L2"; action: "APPROVE" | "REJECT" | "RETURN_FOR_CORRECTION"; comments?: string }) =>
      vars.level === "L1"
        ? expensesApi.l1Action(params.id, vars.action, vars.comments)
        : expensesApi.l2Action(params.id, vars.action, vars.comments),
    onSuccess: () => {
      toast.success("Action recorded");
      setActionDialog(null);
      setComments("");
      invalidate();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const reimburseMutation = useMutation({
    mutationFn: () => expensesApi.markReimbursed(params.id),
    onSuccess: () => {
      toast.success("Marked as reimbursed");
      invalidate();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  async function handleUpload(lineItemId: string, file: File): Promise<void> {
    setUploadingItemId(lineItemId);
    try {
      await expensesApi.uploadAttachment(params.id, lineItemId, file);
      toast.success("Receipt uploaded");
      invalidate();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploadingItemId(null);
    }
  }

  if (claimQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const claim = claimQuery.data;
  if (!claim) return <p>Claim not found.</p>;

  const isOwner = claim.employeeId === user?.id;
  const canEdit = isOwner && (claim.status === "DRAFT" || claim.status === "RETURNED_FOR_CORRECTION");
  const canWithdraw = isOwner && (claim.status === "SUBMITTED" || claim.status === "PENDING_L1");
  const canActL1 = hasRole("L1_APPROVER") && claim.status === "PENDING_L1" && claim.l1ApproverId === user?.id;
  const canActL2 = hasRole("L2_APPROVER") && claim.status === "PENDING_L2" && claim.l2ApproverId === user?.id;
  const canReimburse = hasRole("FINANCE") && claim.status === "APPROVED";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{claim.claimNumber}</h1>
          <p className="text-muted-foreground">Submitted by {claim.employee.fullName}</p>
        </div>
        <StatusBadge status={claim.status} />
      </div>

      {claim.exceedsPolicy && (
        <div className="rounded-md border border-warning bg-warning/10 p-3 text-sm">
          One or more line items exceed the configured policy limit for their category. This is informational only
          and does not block approval.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-muted-foreground">Total Amount</p>
            <p className="font-medium">{formatCurrency(claim.totalAmount)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Cost Center</p>
            <p className="font-medium">{claim.costCenter || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Project Code</p>
            <p className="font-medium">{claim.projectCode || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">L1 Approver</p>
            <p className="font-medium">{claim.l1Approver?.fullName || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">L2 Approver</p>
            <p className="font-medium">{claim.l2Approver?.fullName || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Submitted</p>
            <p className="font-medium">{claim.submittedAt ? formatDate(claim.submittedAt) : "—"}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Line Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {claim.lineItems.map((item) => (
            <div key={item.id} className="rounded-lg border p-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium">{item.category.name}</p>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(item.dateIncurred)}</p>
                </div>
                <p className="font-semibold">{formatCurrency(item.amount)}</p>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {item.attachments?.map((att) => (
                  <span key={att.id} className="rounded bg-muted px-2 py-1 text-xs">
                    {att.fileName}
                  </span>
                ))}
                {canEdit && (
                  <label className="cursor-pointer">
                    <span className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-accent">
                      {uploadingItemId === item.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      Attach receipt
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUpload(item.id, file);
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {claim.approvalActions && claim.approvalActions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Audit Trail</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm">
              {claim.approvalActions.map((action) => (
                <li key={action.id} className="border-l-2 pl-3">
                  <p className="font-medium">
                    {action.actor.fullName} — {action.actionType.replace(/_/g, " ")}
                    {action.level ? ` (${action.level})` : ""}
                  </p>
                  {action.comments && <p className="text-muted-foreground">&ldquo;{action.comments}&rdquo;</p>}
                  <p className="text-xs text-muted-foreground">{formatDateTime(action.createdAt)}</p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        {canEdit && (
          <Button variant="outline" onClick={() => router.push(`/claims/${claim.id}/edit`)}>
            Edit
          </Button>
        )}
        {canEdit && (
          <Button onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending}>
            {submitMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Submit
          </Button>
        )}
        {canWithdraw && (
          <Button variant="destructive" onClick={() => withdrawMutation.mutate()} disabled={withdrawMutation.isPending}>
            <Ban className="h-4 w-4" />
            Withdraw
          </Button>
        )}
        {(canActL1 || canActL2) && (
          <>
            <Button
              variant="outline"
              onClick={() => setActionDialog({ level: canActL1 ? "L1" : "L2", action: "RETURN_FOR_CORRECTION" })}
            >
              <RotateCcw className="h-4 w-4" />
              Return for Correction
            </Button>
            <Button
              variant="destructive"
              onClick={() => setActionDialog({ level: canActL1 ? "L1" : "L2", action: "REJECT" })}
            >
              <X className="h-4 w-4" />
              Reject
            </Button>
            <Button onClick={() => setActionDialog({ level: canActL1 ? "L1" : "L2", action: "APPROVE" })}>
              <Check className="h-4 w-4" />
              Approve
            </Button>
          </>
        )}
        {canReimburse && (
          <Button onClick={() => reimburseMutation.mutate()} disabled={reimburseMutation.isPending}>
            {reimburseMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Mark as Reimbursed
          </Button>
        )}
      </div>

      <Dialog open={actionDialog !== null} onOpenChange={(open) => !open && setActionDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.action === "APPROVE" && "Approve claim"}
              {actionDialog?.action === "REJECT" && "Reject claim"}
              {actionDialog?.action === "RETURN_FOR_CORRECTION" && "Return claim for correction"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Comments {actionDialog?.action !== "APPROVE" && "(required)"}</Label>
            <Textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3} />
          </div>
          <Separator />
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>
              Cancel
            </Button>
            <Button
              disabled={actionMutation.isPending || (actionDialog?.action !== "APPROVE" && !comments)}
              onClick={() => actionDialog && actionMutation.mutate({ ...actionDialog, comments: comments || undefined })}
            >
              {actionMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
