"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Copy, Printer, Stethoscope, UserSearch } from "lucide-react";
import type { SerializedSymptomAssessment, SerializedDoctor } from "@/lib/types";

export function AssessmentCard({ assessment }: { assessment: SerializedSymptomAssessment }) {
  const [doctors, setDoctors] = useState<SerializedDoctor[] | null>(null);
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  const specialization = assessment.suggestedSpecialization;

  useEffect(() => {
    if (!specialization?._id) return;
    let cancelled = false;

    async function loadDoctors() {
      setLoadingDoctors(true);
      try {
        const res = await fetch(`/api/doctors?specialization=${specialization!._id}`);
        const json = await res.json();
        if (!cancelled) setDoctors(json.data?.doctors ?? []);
      } catch {
        if (!cancelled) setDoctors([]);
      } finally {
        if (!cancelled) setLoadingDoctors(false);
      }
    }

    loadDoctors();
    return () => {
      cancelled = true;
    };
  }, [specialization]);

  function handleCopy() {
    if (!assessment.summary) return;
    navigator.clipboard.writeText(assessment.summary);
    toast.success("Summary copied to clipboard");
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-4">
      <Card id="assessment-summary-card" className="print:shadow-none">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="size-4" />
            Symptom Summary
          </CardTitle>
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="size-3.5" />
              Copy
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="size-3.5" />
              Print
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <pre className="whitespace-pre-wrap font-sans text-sm">{assessment.summary}</pre>
        </CardContent>
      </Card>

      {specialization && (
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <UserSearch className="size-4" />
            Find a {specialization.name}
          </h3>
          {loadingDoctors ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-40" />
              ))}
            </div>
          ) : doctors && doctors.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {doctors.map((d) => (
                <DoctorCard key={d._id} doctor={d} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={UserSearch}
              title="No matching doctors yet"
              description="We couldn't find a verified doctor in this specialization right now."
            />
          )}
        </div>
      )}

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #assessment-summary-card, #assessment-summary-card * { visibility: visible; }
          #assessment-summary-card { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
}
