"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Check, X, Loader2 } from "lucide-react";

export function DoctorVerifyActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function updateStatus(verificationStatus: "VERIFIED" | "REJECTED") {
    setLoading(verificationStatus);
    const res = await fetch(`/api/admin/doctors/${id}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus }),
    });
    const json = await res.json();
    setLoading(null);

    if (!res.ok) {
      toast.error(json.error || "Could not update doctor");
      return;
    }

    toast.success(`Doctor ${verificationStatus.toLowerCase()}`);
    router.refresh();
  }

  if (status === "VERIFIED") {
    return (
      <Button variant="outline" size="sm" disabled={loading !== null} onClick={() => updateStatus("REJECTED")}>
        {loading === "REJECTED" && <Loader2 className="size-3.5 animate-spin" />}
        Revoke
      </Button>
    );
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={loading !== null} onClick={() => updateStatus("VERIFIED")}>
        {loading === "VERIFIED" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
        Verify
      </Button>
      <Button variant="outline" size="sm" disabled={loading !== null} onClick={() => updateStatus("REJECTED")}>
        {loading === "REJECTED" ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
        Reject
      </Button>
    </div>
  );
}
