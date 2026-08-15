"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { specializationSchema } from "@/lib/validations/specialization";
import { Loader2, Plus, Trash2 } from "lucide-react";

type Specialization = { _id: string; name: string; description?: string };

export function SpecializationsManager({ specializations }: { specializations: Specialization[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const parsed = specializationSchema.safeParse({ name, description });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/specializations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      toast.error(json.error || "Could not create specialization");
      return;
    }

    toast.success("Specialization added");
    setName("");
    setDescription("");
    router.refresh();
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    const res = await fetch(`/api/admin/specializations/${id}`, { method: "DELETE" });
    const json = await res.json();
    setDeletingId(null);

    if (!res.ok) {
      toast.error(json.error || "Could not delete specialization");
      return;
    }

    toast.success("Specialization removed");
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1 h-fit">
        <CardHeader>
          <CardTitle className="text-base">Add Specialization</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="spec-name">Name</Label>
              <Input id="spec-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="spec-desc">Description</Label>
              <Input
                id="spec-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              Add
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-3">
        {specializations.map((s) => (
          <Card key={s._id}>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="font-medium">{s.name}</p>
                {s.description && <p className="text-sm text-muted-foreground">{s.description}</p>}
              </div>
              <AlertDialog>
                <AlertDialogTrigger
                  render={<Button variant="ghost" size="icon" disabled={deletingId === s._id} />}
                >
                  {deletingId === s._id ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4 text-destructive" />
                  )}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete {s.name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This cannot be undone. Doctors currently linked to this specialization will
                      be unaffected until reassigned.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleDelete(s._id)}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
