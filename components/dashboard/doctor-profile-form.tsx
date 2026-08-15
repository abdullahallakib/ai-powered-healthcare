"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CONSULTATION_MODES } from "@/lib/constants";
import { doctorProfileSchema } from "@/lib/validations/doctor";
import { Loader2 } from "lucide-react";

type Specialization = { _id: string; name: string };

type Profile = {
  specialization?: string | { _id: string };
  qualifications?: string[];
  experience?: number;
  bio?: string;
  consultationFee?: number;
  clinicName?: string;
  clinicAddress?: string;
  city?: string;
  consultationMode?: string;
};

const modeLabel: Record<string, string> = {
  IN_PERSON: "In-person",
  ONLINE: "Online",
  BOTH: "In-person & Online",
};

export function DoctorProfileForm({
  specializations,
  profile,
}: {
  specializations: Specialization[];
  profile: Profile | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const specId =
    typeof profile?.specialization === "object"
      ? profile.specialization._id
      : (profile?.specialization ?? "");

  const [form, setForm] = useState({
    specialization: specId,
    qualifications: profile?.qualifications?.join(", ") ?? "",
    experience: profile?.experience?.toString() ?? "",
    bio: profile?.bio ?? "",
    consultationFee: profile?.consultationFee?.toString() ?? "",
    clinicName: profile?.clinicName ?? "",
    clinicAddress: profile?.clinicAddress ?? "",
    city: profile?.city ?? "",
    consultationMode: profile?.consultationMode ?? "IN_PERSON",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const payload = {
      ...form,
      qualifications: form.qualifications
        .split(",")
        .map((q) => q.trim())
        .filter(Boolean),
    };

    const parsed = doctorProfileSchema.safeParse(payload);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[issue.path[0] as string] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setLoading(true);

    const res = await fetch("/api/doctors/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      toast.error(json.error || "Could not save profile");
      return;
    }

    toast.success("Profile saved. It will be reviewed for verification.");
    router.push("/doctor/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Specialization</Label>
          <Select
            value={form.specialization}
            onValueChange={(v) => setForm({ ...form, specialization: v ?? "" })}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select specialization" />
            </SelectTrigger>
            <SelectContent>
              {specializations.map((s) => (
                <SelectItem key={s._id} value={s._id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.specialization && <p className="text-sm text-destructive">{errors.specialization}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="experience">Years of experience</Label>
          <Input
            id="experience"
            type="number"
            min={0}
            value={form.experience}
            onChange={(e) => setForm({ ...form, experience: e.target.value })}
          />
          {errors.experience && <p className="text-sm text-destructive">{errors.experience}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="qualifications">Qualifications (comma separated)</Label>
        <Input
          id="qualifications"
          placeholder="MBBS, MD (Cardiology)"
          value={form.qualifications}
          onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
        />
        {errors.qualifications && <p className="text-sm text-destructive">{errors.qualifications}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          rows={4}
          placeholder="Tell patients about your experience and approach to care"
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fee">Consultation fee ($)</Label>
          <Input
            id="fee"
            type="number"
            min={0}
            value={form.consultationFee}
            onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
          />
          {errors.consultationFee && (
            <p className="text-sm text-destructive">{errors.consultationFee}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label>Consultation mode</Label>
          <Select
            value={form.consultationMode}
            onValueChange={(v) => setForm({ ...form, consultationMode: v ?? "IN_PERSON" })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONSULTATION_MODES.map((m) => (
                <SelectItem key={m} value={m}>
                  {modeLabel[m]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          {errors.city && <p className="text-sm text-destructive">{errors.city}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="clinicName">Clinic name</Label>
          <Input
            id="clinicName"
            value={form.clinicName}
            onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="clinicAddress">Clinic address</Label>
        <Input
          id="clinicAddress"
          value={form.clinicAddress}
          onChange={(e) => setForm({ ...form, clinicAddress: e.target.value })}
        />
      </div>

      <Button type="submit" disabled={loading}>
        {loading && <Loader2 className="size-4 animate-spin" />}
        Save Profile
      </Button>
    </form>
  );
}
