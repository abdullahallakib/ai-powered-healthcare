import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
      <ShieldAlert className="size-4" />
      <AlertTitle>Not a substitute for medical care</AlertTitle>
      <AlertDescription className="text-amber-800 dark:text-amber-300">
        This AI assistant is not a doctor and cannot diagnose or prescribe medication. For
        emergencies, seek immediate medical care.
      </AlertDescription>
    </Alert>
  );
}
