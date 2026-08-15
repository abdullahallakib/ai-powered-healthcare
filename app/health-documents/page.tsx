import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { ROLES } from "@/lib/constants";
import { roleHome } from "@/lib/site";
import { getPatientHealthDocuments } from "@/lib/data/health-documents";
import { DisclaimerBanner } from "@/components/ai/disclaimer-banner";
import { DocumentUpload } from "@/components/ai/document-upload";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { FileText, Pill, ClipboardList } from "lucide-react";
import type { SerializedHealthDocument } from "@/lib/types";

export const metadata: Metadata = { title: "Health Documents" };

const typeIcon: Record<string, typeof FileText> = {
  PRESCRIPTION: Pill,
  REPORT: ClipboardList,
  OTHER: FileText,
};

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  PROCESSED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  FAILED: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export default async function HealthDocumentsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/health-documents");
  }
  if (session.user.role !== ROLES.PATIENT) {
    redirect(roleHome[session.user.role] ?? "/");
  }

  const documents: SerializedHealthDocument[] = await getPatientHealthDocuments(session.user.id);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Health Documents</h1>
        <p className="mt-1 text-muted-foreground">
          Upload prescriptions and reports to get a plain-language summary.
        </p>
      </div>

      <div className="space-y-6">
        <DisclaimerBanner />
        <DocumentUpload />

        {documents.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Upload a prescription or report to see it here."
          />
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => {
              const Icon = typeIcon[doc.type] ?? FileText;
              return (
                <Link key={doc._id} href={`/health-documents/${doc._id}`}>
                  <Card className="transition-shadow hover:shadow-md">
                    <CardContent className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{doc.originalFilename}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="secondary" className="font-normal">
                        {doc.type.charAt(0) + doc.type.slice(1).toLowerCase()}
                      </Badge>
                      <Badge className={`border-0 font-medium ${statusStyles[doc.status]}`}>
                        {doc.status.charAt(0) + doc.status.slice(1).toLowerCase()}
                      </Badge>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
