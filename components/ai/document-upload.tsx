"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UploadCloud, Loader2 } from "lucide-react";
import type { DocumentType } from "@/lib/constants";

const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const ACCEPTED = ".jpg,.jpeg,.png,.webp,.pdf";

const TYPE_OPTIONS: { value: DocumentType; label: string }[] = [
  { value: "PRESCRIPTION", label: "Prescription" },
  { value: "REPORT", label: "Report" },
  { value: "OTHER", label: "Other" },
];

export function DocumentUpload() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<DocumentType>("PRESCRIPTION");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);

  function pickFile(f: File | null) {
    if (!f) {
      setFile(null);
      return;
    }
    if (f.size > MAX_SIZE_BYTES) {
      toast.error("File is too large. Maximum size is 10MB.");
      return;
    }
    setFile(f);
  }

  async function handleUpload() {
    if (!file) {
      toast.error("Please choose a file to upload");
      return;
    }
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    try {
      const res = await fetch("/api/health-documents", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not upload document");
        return;
      }
      toast.success("Document uploaded");
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
      router.push(`/health-documents/${json.data._id}`);
    } catch {
      toast.error("Could not upload document");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border p-4">
      <div className="space-y-2">
        <Label>Document type</Label>
        <Select value={type} onValueChange={(v) => setType(v as DocumentType)}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pickFile(e.dataTransfer.files?.[0] ?? null);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:bg-accent/40"
        }`}
      >
        <UploadCloud className="size-8 text-muted-foreground" />
        <p className="text-sm font-medium">
          {file ? file.name : "Click to choose a file or drag it here"}
        </p>
        <p className="text-xs text-muted-foreground">JPG, PNG, WEBP, or PDF — up to 10MB</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
      </div>

      <Button onClick={handleUpload} disabled={uploading || !file} className="w-full sm:w-auto">
        {uploading && <Loader2 className="size-4 animate-spin" />}
        Upload document
      </Button>
    </div>
  );
}
