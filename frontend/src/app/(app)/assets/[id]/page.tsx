"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Download } from "lucide-react";
import { assetsApi } from "@/lib/api/assets";
import { extractErrorMessage } from "@/lib/api-client";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/layout/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

type DialogKind = "issue" | "return" | "transfer" | "maintenance" | "retire" | "lost" | "damaged" | null;

export default function AssetDetailPage(): React.JSX.Element {
  const params = useParams<{ id: string }>();
  const { hasRole } = useAuth();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [formValue, setFormValue] = useState("");
  const [formValue2, setFormValue2] = useState("");

  const historyQuery = useQuery({
    queryKey: ["asset", params.id],
    queryFn: () => assetsApi.history(params.id),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["asset", params.id] });

  const closeDialog = () => {
    setDialog(null);
    setFormValue("");
    setFormValue2("");
  };

  const issueMutation = useMutation({
    mutationFn: (vars: { employeeId: string; issueCondition: string }) =>
      assetsApi.issue(params.id, vars.employeeId, vars.issueCondition),
    onSuccess: () => {
      toast.success("Asset issued");
      invalidate();
      closeDialog();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const returnMutation = useMutation({
    mutationFn: (condition: string) => assetsApi.returnAsset(params.id, condition),
    onSuccess: () => {
      toast.success("Asset returned");
      invalidate();
      closeDialog();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const transferMutation = useMutation({
    mutationFn: (vars: { toEmployeeId: string; condition: string }) =>
      assetsApi.transfer(params.id, vars.toEmployeeId, vars.condition),
    onSuccess: () => {
      toast.success("Asset transferred");
      invalidate();
      closeDialog();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const maintenanceMutation = useMutation({
    mutationFn: (description: string) => assetsApi.logMaintenance(params.id, { description }),
    onSuccess: () => {
      toast.success("Maintenance logged");
      invalidate();
      closeDialog();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const retireMutation = useMutation({
    mutationFn: (reason: string) => assetsApi.retire(params.id, reason),
    onSuccess: () => {
      toast.success("Asset retired");
      invalidate();
      closeDialog();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const lostDamagedMutation = useMutation({
    mutationFn: (vars: { type: "LOST" | "DAMAGED"; details: string }) =>
      assetsApi.reportLostDamaged(params.id, vars.type, vars.details),
    onSuccess: () => {
      toast.success("Reported");
      invalidate();
      closeDialog();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  if (historyQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const asset = historyQuery.data;
  if (!asset) return <p>Asset not found.</p>;

  const isAdmin = hasRole("ADMIN");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{asset.assetTag}</h1>
          <p className="text-muted-foreground">{asset.makeModel}</p>
        </div>
        <StatusBadge status={asset.status} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-muted-foreground">Category</p>
            <p className="font-medium">{asset.category}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Serial Number</p>
            <p className="font-medium">{asset.serialNumber}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Condition</p>
            <p className="font-medium">{asset.condition}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Purchase Cost</p>
            <p className="font-medium">{formatCurrency(asset.purchaseCost)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Purchase Date</p>
            <p className="font-medium">{formatDate(asset.purchaseDate)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Warranty Expiry</p>
            <p className="font-medium">{asset.warrantyExpiry ? formatDate(asset.warrantyExpiry) : "—"}</p>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex flex-wrap gap-2">
          {asset.status === "IN_STOCK" && (
            <Button size="sm" onClick={() => setDialog("issue")}>
              Issue
            </Button>
          )}
          {asset.status === "ISSUED" && (
            <>
              <Button size="sm" variant="outline" onClick={() => setDialog("return")}>
                Return
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialog("transfer")}>
                Transfer
              </Button>
            </>
          )}
          <Button size="sm" variant="outline" onClick={() => setDialog("maintenance")}>
            Log Maintenance
          </Button>
          {asset.status !== "ISSUED" && asset.status !== "RETIRED" && (
            <Button size="sm" variant="outline" onClick={() => setDialog("retire")}>
              Retire
            </Button>
          )}
          <Button size="sm" variant="destructive" onClick={() => setDialog("lost")}>
            Report Lost
          </Button>
          <Button size="sm" variant="destructive" onClick={() => setDialog("damaged")}>
            Report Damaged
          </Button>
          <a href={assetsApi.handoverDocumentUrl(asset.id, "ISSUE")} target="_blank" rel="noreferrer">
            <Button size="sm" variant="ghost">
              <Download className="h-4 w-4" />
              Handover Doc
            </Button>
          </a>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3 text-sm">
            {asset.events.map((event) => (
              <li key={event.id} className="border-l-2 pl-3">
                <p className="font-medium">
                  {event.eventType.replace(/_/g, " ")} — {event.actor.fullName}
                </p>
                {event.details && <p className="text-muted-foreground">{event.details}</p>}
                <p className="text-xs text-muted-foreground">{formatDateTime(event.createdAt)}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Issue dialog */}
      <Dialog open={dialog === "issue"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Issue Asset</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Employee ID</Label>
            <Input value={formValue} onChange={(e) => setFormValue(e.target.value)} placeholder="user-uuid" />
            <Label>Condition</Label>
            <Input value={formValue2} onChange={(e) => setFormValue2(e.target.value)} placeholder="New" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              disabled={!formValue || !formValue2 || issueMutation.isPending}
              onClick={() => issueMutation.mutate({ employeeId: formValue, issueCondition: formValue2 })}
            >
              {issueMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "return"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Return Asset</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Return Condition</Label>
            <Input value={formValue} onChange={(e) => setFormValue(e.target.value)} placeholder="Good" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button disabled={!formValue || returnMutation.isPending} onClick={() => returnMutation.mutate(formValue)}>
              {returnMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "transfer"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Asset</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Target Employee ID</Label>
            <Input value={formValue} onChange={(e) => setFormValue(e.target.value)} placeholder="user-uuid" />
            <Label>Condition</Label>
            <Input value={formValue2} onChange={(e) => setFormValue2(e.target.value)} placeholder="Good" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              disabled={!formValue || !formValue2 || transferMutation.isPending}
              onClick={() => transferMutation.mutate({ toEmployeeId: formValue, condition: formValue2 })}
            >
              {transferMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "maintenance"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Maintenance</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Description</Label>
            <Input value={formValue} onChange={(e) => setFormValue(e.target.value)} placeholder="Battery replacement" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button disabled={!formValue || maintenanceMutation.isPending} onClick={() => maintenanceMutation.mutate(formValue)}>
              {maintenanceMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "retire"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Retire Asset</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Reason</Label>
            <Input value={formValue} onChange={(e) => setFormValue(e.target.value)} placeholder="End of life" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button disabled={!formValue || retireMutation.isPending} onClick={() => retireMutation.mutate(formValue)}>
              {retireMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "lost" || dialog === "damaged"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report {dialog === "lost" ? "Lost" : "Damaged"} Asset</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Details</Label>
            <Input value={formValue} onChange={(e) => setFormValue(e.target.value)} placeholder="Details" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              disabled={!formValue || lostDamagedMutation.isPending}
              onClick={() => lostDamagedMutation.mutate({ type: dialog === "lost" ? "LOST" : "DAMAGED", details: formValue })}
            >
              {lostDamagedMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
