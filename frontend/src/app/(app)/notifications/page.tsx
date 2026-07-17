"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api/reports";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default function NotificationsPage(): React.JSX.Element {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["notifications"], queryFn: () => notificationsApi.list() });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Notifications</h1>
          <p className="text-muted-foreground">Status changes and SLA alerts.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => markAllReadMutation.mutate()}>
          Mark all read
        </Button>
      </div>
      <Card>
        <CardContent className="divide-y pt-6">
          {query.isLoading && <Skeleton className="h-24 w-full" />}
          {query.data?.length === 0 && <p className="text-sm text-muted-foreground">No notifications yet.</p>}
          {query.data?.map((n) => (
            <div key={n.id} className="flex items-start justify-between gap-3 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">{n.title}</p>
                  {!n.isRead && <Badge variant="warning">New</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{n.message}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <Button size="sm" variant="ghost" onClick={() => markReadMutation.mutate(n.id)}>
                  Mark read
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
