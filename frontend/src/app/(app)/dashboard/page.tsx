"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Receipt, ClipboardCheck, Package, IndianRupee } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { expensesApi } from "@/lib/api/expenses";
import { assetsApi } from "@/lib/api/assets";
import { reportsApi } from "@/lib/api/reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";

function StatCard({
  title,
  value,
  icon: Icon,
  href,
  loading,
}: {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  loading?: boolean;
}): React.JSX.Element {
  return (
    <Link href={href}>
      <Card className="transition-colors hover:bg-accent/50">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>{loading ? <Skeleton className="h-7 w-20" /> : <div className="text-2xl font-bold">{value}</div>}</CardContent>
      </Card>
    </Link>
  );
}

export default function DashboardPage(): React.JSX.Element {
  const { user, hasRole } = useAuth();

  const myClaimsQuery = useQuery({
    queryKey: ["dashboard", "my-claims"],
    queryFn: () => expensesApi.myClaims({ page: 1, pageSize: 1 }),
  });

  const myAssetsQuery = useQuery({
    queryKey: ["dashboard", "my-assets"],
    queryFn: () => assetsApi.myAssets(),
  });

  const pendingL1Query = useQuery({
    queryKey: ["dashboard", "pending-l1"],
    queryFn: () => expensesApi.pendingForMe("L1", { page: 1, pageSize: 1 }),
    enabled: hasRole("L1_APPROVER"),
  });

  const pendingL2Query = useQuery({
    queryKey: ["dashboard", "pending-l2"],
    queryFn: () => expensesApi.pendingForMe("L2", { page: 1, pageSize: 1 }),
    enabled: hasRole("L2_APPROVER"),
  });

  const summaryQuery = useQuery({
    queryKey: ["dashboard", "claims-summary"],
    queryFn: () => reportsApi.claimsSummary(),
    enabled: hasRole("ADMIN", "FINANCE", "L2_APPROVER"),
  });

  const pendingApprovals = (pendingL1Query.data?.total ?? 0) + (pendingL2Query.data?.total ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Welcome back, {user?.fullName?.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Here&apos;s what&apos;s happening across the system.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="My Claims"
          value={String(myClaimsQuery.data?.total ?? 0)}
          icon={Receipt}
          href="/claims"
          loading={myClaimsQuery.isLoading}
        />
        <StatCard
          title="My Assets"
          value={String(myAssetsQuery.data?.length ?? 0)}
          icon={Package}
          href="/assets"
          loading={myAssetsQuery.isLoading}
        />
        {(hasRole("L1_APPROVER") || hasRole("L2_APPROVER")) && (
          <StatCard
            title="Pending Approvals"
            value={String(pendingApprovals)}
            icon={ClipboardCheck}
            href="/approvals"
            loading={pendingL1Query.isLoading || pendingL2Query.isLoading}
          />
        )}
        {hasRole("ADMIN", "FINANCE", "L2_APPROVER") && (
          <StatCard
            title="Total Reimbursed"
            value={summaryQuery.data ? formatCurrency(summaryQuery.data.totalReimbursedAmount) : "—"}
            icon={IndianRupee}
            href="/reports"
            loading={summaryQuery.isLoading}
          />
        )}
      </div>

      {hasRole("ADMIN", "FINANCE", "L2_APPROVER") && summaryQuery.data && (
        <Card>
          <CardHeader>
            <CardTitle>Claims by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {summaryQuery.data.byStatus.map((s) => (
                <div key={s.status} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{s.status.replace(/_/g, " ")}</p>
                  <p className="text-xl font-semibold">{s.count}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
