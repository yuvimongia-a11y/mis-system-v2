"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usersApi } from "@/lib/api/users";
import { extractErrorMessage } from "@/lib/api-client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDepartmentsPage(): React.JSX.Element {
  const [name, setName] = useState("");
  const queryClient = useQueryClient();

  const query = useQuery({ queryKey: ["departments"], queryFn: () => usersApi.listDepartments() });

  const createMutation = useMutation({
    mutationFn: () => usersApi.createDepartment(name),
    onSuccess: () => {
      toast.success("Department created");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-4 flex gap-3">
          <Input placeholder="Department name" value={name} onChange={(e) => setName(e.target.value)} className="max-w-xs" />
          <Button disabled={!name || createMutation.isPending} onClick={() => createMutation.mutate()}>
            Add Department
          </Button>
        </div>
        {query.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data?.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.name}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
