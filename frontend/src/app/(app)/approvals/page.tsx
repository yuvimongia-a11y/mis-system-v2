"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { expensesApi } from "@/lib/api/expenses";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils";

function ApprovalTable({ level }: { level: "L1" | "L2" }): React.JSX.Element {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["pending-approval", level, page],
    queryFn: () => expensesApi.pendingForMe(level, { page, pageSize: 10 }),
  });

  if (query.isLoading) {
    return (
      <div className="space-y-2 pt-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Claim #</TableHead>
            <TableHead>Employee</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Submitted</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {query.data?.items.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-muted-foreground">
                Nothing pending your approval.
              </TableCell>
            </TableRow>
          )}
          {query.data?.items.map((claim) => (
            <TableRow key={claim.id}>
              <TableCell>
                <Link href={`/claims/${claim.id}`} className="font-medium hover:underline">
                  {claim.claimNumber}
                </Link>
              </TableCell>
              <TableCell>{claim.employee?.fullName}</TableCell>
              <TableCell>{formatCurrency(claim.totalAmount)}</TableCell>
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
  );
}

export default function ApprovalsPage(): React.JSX.Element {
  const { hasRole } = useAuth();
  const isL1 = hasRole("L1_APPROVER");
  const isL2 = hasRole("L2_APPROVER");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Approvals</h1>
        <p className="text-muted-foreground">Claims awaiting your review.</p>
      </div>
      <Card>
        <CardContent className="pt-6">
          {isL1 && isL2 ? (
            <Tabs defaultValue="L1">
              <TabsList>
                <TabsTrigger value="L1">L1 Approvals</TabsTrigger>
                <TabsTrigger value="L2">L2 Approvals</TabsTrigger>
              </TabsList>
              <TabsContent value="L1">
                <ApprovalTable level="L1" />
              </TabsContent>
              <TabsContent value="L2">
                <ApprovalTable level="L2" />
              </TabsContent>
            </Tabs>
          ) : (
            <ApprovalTable level={isL1 ? "L1" : "L2"} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
