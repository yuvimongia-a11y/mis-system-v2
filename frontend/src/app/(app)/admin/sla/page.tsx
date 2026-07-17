"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { expensesApi } from "@/lib/api/expenses";
import { extractErrorMessage } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApprovalLevel } from "@/types";

function SlaCard({ level }: { level: ApprovalLevel }): React.JSX.Element {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["sla-configs"], queryFn: () => expensesApi.listSlaConfigs() });
  const existing = query.data?.find((c) => c.level === level);

  const [daysToAct, setDaysToAct] = useState(existing?.daysToAct ?? 3);
  const [escalationDays, setEscalationDays] = useState(existing?.escalationDays ?? 5);

  const mutation = useMutation({
    mutationFn: () => expensesApi.upsertSlaConfig({ level, daysToAct, escalationDays }),
    onSuccess: () => {
      toast.success(`${level} SLA updated`);
      queryClient.invalidateQueries({ queryKey: ["sla-configs"] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  if (query.isLoading) return <Skeleton className="h-40 w-full" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{level} Approval SLA</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label>Days to Act (warning)</Label>
          <Input type="number" value={daysToAct} onChange={(e) => setDaysToAct(Number(e.target.value))} />
        </div>
        <div className="space-y-1.5">
          <Label>Escalation Days (auto-reassign)</Label>
          <Input type="number" value={escalationDays} onChange={(e) => setEscalationDays(Number(e.target.value))} />
        </div>
        <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          Save
        </Button>
      </CardContent>
    </Card>
  );
}

export default function AdminSlaPage(): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <SlaCard level="L1" />
      <SlaCard level="L2" />
    </div>
  );
}
