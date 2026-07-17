"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { reportsApi } from "@/lib/api/reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function ReportsPage(): React.JSX.Element {
  const summaryQuery = useQuery({ queryKey: ["reports", "summary"], queryFn: () => reportsApi.claimsSummary() });
  const turnaroundQuery = useQuery({ queryKey: ["reports", "turnaround"], queryFn: () => reportsApi.approvalTurnaround() });
  const spendQuery = useQuery({ queryKey: ["reports", "spend"], queryFn: () => reportsApi.spendBreakdown() });
  const assetQuery = useQuery({ queryKey: ["reports", "assets"], queryFn: () => reportsApi.assetUtilization() });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports & Analytics</h1>
        <p className="text-muted-foreground">Organization-wide expense and asset insights.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Total Claims</CardTitle>
          </CardHeader>
          <CardContent>
            {summaryQuery.isLoading ? <Skeleton className="h-8 w-16" /> : <p className="text-2xl font-bold">{summaryQuery.data?.totalClaims}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Total Reimbursed</CardTitle>
          </CardHeader>
          <CardContent>
            {summaryQuery.isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <p className="text-2xl font-bold">{formatCurrency(summaryQuery.data?.totalReimbursedAmount ?? 0)}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Avg L1 / L2 Turnaround</CardTitle>
          </CardHeader>
          <CardContent>
            {turnaroundQuery.isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <p className="text-2xl font-bold">
                {turnaroundQuery.data?.avgL1TurnaroundHours ?? "—"}h / {turnaroundQuery.data?.avgL2TurnaroundHours ?? "—"}h
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Spend by Category</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          {spendQuery.isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendQuery.data?.byCategory ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Bar dataKey="totalAmount" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Asset Utilization</CardTitle>
          <div className="flex gap-2">
            <a href={reportsApi.exportUrl("asset-per-employee", "csv")}>
              <Button size="sm" variant="outline">
                <Download className="h-4 w-4" />
                CSV
              </Button>
            </a>
            <a href={reportsApi.exportUrl("asset-per-employee", "xlsx")}>
              <Button size="sm" variant="outline">
                <Download className="h-4 w-4" />
                Excel
              </Button>
            </a>
            <a href={reportsApi.exportUrl("asset-per-employee", "pdf")}>
              <Button size="sm" variant="outline">
                <Download className="h-4 w-4" />
                PDF
              </Button>
            </a>
          </div>
        </CardHeader>
        <CardContent>
          {assetQuery.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {assetQuery.data?.byStatus.map((s) => (
                <div key={s.status} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{s.status.replace(/_/g, " ")}</p>
                  <p className="text-xl font-semibold">{s.count}</p>
                </div>
              ))}
            </div>
          )}
          {assetQuery.data && assetQuery.data.assetsNearingWarrantyExpiry.length > 0 && (
            <div className="mt-4 rounded-md border border-warning bg-warning/10 p-3 text-sm">
              {assetQuery.data.assetsNearingWarrantyExpiry.length} asset(s) have warranty expiring within 60 days.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
