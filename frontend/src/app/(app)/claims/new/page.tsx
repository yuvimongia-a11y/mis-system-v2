"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { expensesApi } from "@/lib/api/expenses";
import { extractErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

const lineItemSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  dateIncurred: z.string().min(1, "Date is required"),
  description: z.string().min(1, "Description is required"),
});

const claimSchema = z.object({
  costCenter: z.string().optional(),
  projectCode: z.string().optional(),
  lineItems: z.array(lineItemSchema).min(1, "Add at least one line item"),
});


export default function NewClaimPage(): React.JSX.Element {
  const router = useRouter();
  const [submitting, setSubmitting] = useState<"draft" | "submit" | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["expense-categories"],
    queryFn: () => expensesApi.listCategories(),
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      lineItems: [{ categoryId: "", amount: 0, dateIncurred: new Date().toISOString().slice(0, 10), description: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lineItems" });

  async function onSave(values: z.infer<typeof claimSchema>, submit: boolean): Promise<void> {
    setSubmitting(submit ? "submit" : "draft");
    try {
      const claim = await expensesApi.create({ ...values, submit });
      toast.success(submit ? "Claim submitted for L1 approval" : "Draft saved");
      router.push(`/claims/${claim.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Expense Claim</h1>
        <p className="text-muted-foreground">Add one or more line items. Receipts can be attached after saving.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Claim Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Cost Center (optional)</Label>
              <Input {...register("costCenter")} placeholder="CC-ENG-01" />
            </div>
            <div className="space-y-2">
              <Label>Project Code (optional)</Label>
              <Input {...register("projectCode")} placeholder="PRJ-2026-Q3" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Line Items</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              append({ categoryId: "", amount: 0, dateIncurred: new Date().toISOString().slice(0, 10), description: "" })
            }
          >
            <Plus className="h-4 w-4" />
            Add item
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {errors.lineItems?.root && <p className="text-sm text-destructive">{errors.lineItems.root.message}</p>}
          {fields.map((field, index) => (
            <div key={field.id}>
              {index > 0 && <Separator className="mb-4" />}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select onValueChange={(v) => register(`lineItems.${index}.categoryId`).onChange({ target: { value: v } })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoriesQuery.data?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" {...register(`lineItems.${index}.categoryId`)} />
                  {errors.lineItems?.[index]?.categoryId && (
                    <p className="text-xs text-destructive">{errors.lineItems[index]?.categoryId?.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Amount (₹)</Label>
                  <Input type="number" step="0.01" {...register(`lineItems.${index}.amount`)} />
                  {errors.lineItems?.[index]?.amount && (
                    <p className="text-xs text-destructive">{errors.lineItems[index]?.amount?.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Date Incurred</Label>
                  <Input type="date" {...register(`lineItems.${index}.dateIncurred`)} />
                </div>
                <div className="flex items-end justify-end">
                  {fields.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
                <div className="space-y-1.5 sm:col-span-4">
                  <Label>Description</Label>
                  <Textarea rows={2} {...register(`lineItems.${index}.description`)} placeholder="What was this expense for?" />
                  {errors.lineItems?.[index]?.description && (
                    <p className="text-xs text-destructive">{errors.lineItems[index]?.description?.message}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={submitting !== null}
          onClick={handleSubmit((values) => onSave(values, false))}
        >
          {submitting === "draft" && <Loader2 className="h-4 w-4 animate-spin" />}
          Save as Draft
        </Button>
        <Button type="button" disabled={submitting !== null} onClick={handleSubmit((values) => onSave(values, true))}>
          {submitting === "submit" && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit for Approval
        </Button>
      </div>
    </div>
  );
}
