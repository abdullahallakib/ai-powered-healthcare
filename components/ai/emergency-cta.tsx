import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";

export function EmergencyCta() {
  return (
    <Card className="border-destructive bg-destructive/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="size-5" />
          Seek urgent care now
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p className="font-medium text-destructive">
          What you&apos;ve described may need urgent attention.
        </p>
        <p className="text-muted-foreground">
          Please contact your local emergency services or go to the nearest emergency room
          immediately. Do not wait for a response here.
        </p>
      </CardContent>
    </Card>
  );
}
