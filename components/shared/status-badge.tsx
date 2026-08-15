import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AppointmentStatus, VerificationStatus } from "@/lib/constants";

const styles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  CONFIRMED: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  COMPLETED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  CANCELLED: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  NO_SHOW: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300",
  VERIFIED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export function StatusBadge({ status }: { status: AppointmentStatus | VerificationStatus }) {
  return (
    <Badge className={cn("font-medium border-0", styles[status])} variant="secondary">
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </Badge>
  );
}
