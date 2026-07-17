"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { assetsApi } from "@/lib/api/assets";
import { extractErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const schema = z.object({
  category: z.string().min(1, "Required"),
  makeModel: z.string().min(1, "Required"),
  serialNumber: z.string().min(1, "Required"),
  purchaseDate: z.string().min(1, "Required"),
  purchaseCost: z.coerce.number().nonnegative(),
  warrantyExpiry: z.string().optional(),
  condition: z.string().optional(),
});



export default function RegisterAssetPage(): React.JSX.Element {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(values: z.infer<typeof schema>): Promise<void> {
    setSubmitting(true);
    try {
      const asset = await assetsApi.register(values);
      toast.success(`Asset ${asset.assetTag} registered`);
      router.push(`/assets/${asset.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Register Asset</h1>
        <p className="text-muted-foreground">Add a new company asset to the inventory.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Asset Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input {...register("category")} placeholder="Laptop" />
                {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Make / Model</Label>
                <Input {...register("makeModel")} placeholder="Dell Latitude 5440" />
                {errors.makeModel && <p className="text-xs text-destructive">{errors.makeModel.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Serial Number</Label>
                <Input {...register("serialNumber")} />
                {errors.serialNumber && <p className="text-xs text-destructive">{errors.serialNumber.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Purchase Cost (₹)</Label>
                <Input type="number" step="0.01" {...register("purchaseCost")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Purchase Date</Label>
                <Input type="date" {...register("purchaseDate")} />
                {errors.purchaseDate && <p className="text-xs text-destructive">{errors.purchaseDate.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Warranty Expiry (optional)</Label>
                <Input type="date" {...register("warrantyExpiry")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Condition</Label>
              <Input {...register("condition")} placeholder="New" />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Register Asset
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
