"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { expensesApi } from "@/lib/api/expenses";
import { extractErrorMessage } from "@/lib/api-client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

export default function AdminCategoriesPage(): React.JSX.Element {
  const [name, setName] = useState("");
  const [limit, setLimit] = useState("");
  const queryClient = useQueryClient();

  const query = useQuery({ queryKey: ["categories"], queryFn: () => expensesApi.listCategories() });

  const createMutation = useMutation({
    mutationFn: () => expensesApi.createCategory({ name, policyLimit: limit ? Number(limit) : undefined }),
    onSuccess: () => {
      toast.success("Category created");
      setName("");
      setLimit("");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const toggleMutation = useMutation({
    mutationFn: (vars: { id: string; isActive: boolean }) => expensesApi.updateCategory(vars.id, { isActive: vars.isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-4 flex flex-wrap gap-3">
          <Input placeholder="Category name" value={name} onChange={(e) => setName(e.target.value)} className="max-w-xs" />
          <Input
            placeholder="Policy limit (₹, optional)"
            type="number"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="max-w-xs"
          />
          <Button disabled={!name || createMutation.isPending} onClick={() => createMutation.mutate()}>
            Add Category
          </Button>
        </div>
        {query.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Policy Limit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data?.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.policyLimit !== null ? formatCurrency(c.policyLimit) : "—"}</TableCell>
                  <TableCell>
                    <Badge variant={c.isActive ? "success" : "outline"}>{c.isActive ? "Active" : "Inactive"}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleMutation.mutate({ id: c.id, isActive: !c.isActive })}
                    >
                      {c.isActive ? "Disable" : "Enable"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
