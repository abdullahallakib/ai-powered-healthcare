import type { Metadata } from "next";
import { auth } from "@/auth";
import { getPatientProfile } from "@/lib/data/patients";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PatientProfileForm } from "@/components/dashboard/patient-profile-form";

export const metadata: Metadata = { title: "Edit Profile" };

export default async function PatientProfilePage() {
  const session = await auth();
  const profile = await getPatientProfile(session!.user.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
          <CardDescription>Keep your health information up to date.</CardDescription>
        </CardHeader>
        <CardContent>
          <PatientProfileForm profile={profile} />
        </CardContent>
      </Card>
    </div>
  );
}
