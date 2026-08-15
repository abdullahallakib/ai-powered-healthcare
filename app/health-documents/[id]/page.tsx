import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { ROLES } from "@/lib/constants";
import { roleHome } from "@/lib/site";
import { getHealthDocumentById } from "@/lib/data/health-documents";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DocumentDeleteButton } from "@/components/ai/document-delete-button";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata: Metadata = { title: "Document Details" };

export default async function HealthDocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/health-documents");
  }
  if (session.user.role !== ROLES.PATIENT) {
    redirect(roleHome[session.user.role] ?? "/");
  }

  const { id } = await params;
  const document = await getHealthDocumentById(id, session.user.id);
  if (!document) notFound();

  const isImage = document.mimeType.startsWith("image/");
  const isPdf = document.mimeType === "application/pdf";
  const fileUrl = `/api/health-documents/${document._id}/file`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/health-documents"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to documents
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{document.originalFilename}</h1>
          <div className="mt-1 flex items-center gap-2">
            <Badge variant="secondary" className="font-normal">
              {document.type.charAt(0) + document.type.slice(1).toLowerCase()}
            </Badge>
            <span className="text-xs text-muted-foreground">
              Uploaded {new Date(document.createdAt).toLocaleString()}
            </span>
          </div>
        </div>
        <DocumentDeleteButton id={document._id} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Original file</CardTitle>
          </CardHeader>
          <CardContent>
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fileUrl}
                alt={document.originalFilename}
                className="w-full rounded-lg border object-contain"
              />
            ) : isPdf ? (
              <Button nativeButton={false} render={<a href={fileUrl} target="_blank" rel="noopener noreferrer" />}>
                <FileText className="size-4" />
                View PDF
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">Preview not available for this file type.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Extracted information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {document.extraction?.extractionNote && (
              <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                {document.extraction.extractionNote}
              </p>
            )}

            {document.extraction?.medicines && document.extraction.medicines.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Dosage</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Duration</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {document.extraction.medicines.map((m, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell>{m.dosage ?? "—"}</TableCell>
                      <TableCell>{m.frequency ?? "—"}</TableCell>
                      <TableCell>{m.duration ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {document.extraction?.reportValues && document.extraction.reportValues.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Test</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Reference range</TableHead>
                    <TableHead>Out of range</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {document.extraction.reportValues.map((v, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{v.testName}</TableCell>
                      <TableCell>{v.value ?? "—"}</TableCell>
                      <TableCell>{v.referenceRange ?? "—"}</TableCell>
                      <TableCell>{v.outOfRange ? "Yes" : v.outOfRange === false ? "No" : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {document.extraction?.plainExplanation && (
              <div>
                <h4 className="mb-1 text-sm font-medium">In plain language</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {document.extraction.plainExplanation}
                </p>
              </div>
            )}

            {!document.extraction?.medicines?.length && !document.extraction?.reportValues?.length && (
              <p className="text-sm text-muted-foreground">
                {document.status === "PENDING"
                  ? "This document is pending processing."
                  : "No structured data was extracted from this document."}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
