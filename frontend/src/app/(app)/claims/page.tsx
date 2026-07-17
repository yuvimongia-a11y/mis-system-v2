"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { expensesApi } from "@/lib/api/expenses";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/layout/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ClaimStatus } from "@/types";

const STATUS_OPTIONS: ClaimStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "PENDING_L1",
  "PENDING_L2",
  "APPROVED",
  "REJECTED",
  "RETURNED_FOR_CORRECTION",
  "REIMBURSED",
  "WITHDRAWN",
];

export default function ClaimsPage(): React.JSX.Element {
  const { hasRole } = useAuth();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<"mine" | "org">(hasRole("ADMIN", "FINANCE") ? "org" : "mine");

  const query = useQuery({
    queryKey: ["claims", scope, search, status, page],
    queryFn: () => {
      const params = {
        search: search || undefined,
        status: status !== "ALL" ? (status as ClaimStatus) : undefined,
        page,
        pageSize: 10,
      };
      return scope === "org" ? expensesApi.orgWide(params) : expensesApi.myClaims(params);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Expense Claims</h1>
          <p className="text-muted-foreground">Track and manage expense reimbursement claims.</p>
        </div>
        <Link href="/claims/new">
          <Button>
            <Plus className="h-4 w-4" />
            New Claim
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {hasRole("ADMIN", "FINANCE") && (
              <Select value={scope} onValueChange={(v) => setScope(v as "mine" | "org")}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mine">My Claims</SelectItem>
                  <SelectItem value="org">Org-wide</SelectItem>
                </SelectContent>
              </Select>
            )}
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by claim number..."
                className="pl-8"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-56">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {query.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Claim #</TableHead>
                    {scope === "org" && <TableHead>Employee</TableHead>}
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data?.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No claims found.
                      </TableCell>
                    </TableRow>
                  )}
                  {query.data?.items.map((claim) => (
                    <TableRow key={claim.id} className="cursor-pointer">
                      <TableCell>
                        <Link href={`/claims/${claim.id}`} className="font-medium hover:underline">
                          {claim.claimNumber}
                        </Link>
                      </TableCell>
                      {scope === "org" && <TableCell>{claim.employee?.fullName}</TableCell>}
                      <TableCell>{formatCurrency(claim.totalAmount)}</TableCell>
                      <TableCell>
                        <StatusBadge status={claim.status} />
                      </TableCell>
                      <TableCell>{claim.submittedAt ? formatDate(claim.submittedAt) : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {query.data && (
                <Pagination
                  page={query.data.page}
                  totalPages={query.data.totalPages}
                  total={query.data.total}
                  pageSize={query.data.pageSize}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
