import type { Metadata } from "next";
import { connectDB } from "@/lib/db/connect";
import { auth } from "@/auth";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { getSpecializations } from "@/lib/data/specializations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DoctorProfileForm } from "@/components/dashboard/doctor-profile-form";

export const metadata: Metadata = { title: "Doctor Profile" };

export default async function DoctorProfileSetupPage() {
  const session = await auth();
  await connectDB();
  const profile = await DoctorProfile.findOne({ userId: session!.user.id }).lean();
  const specializations = await getSpecializations();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle>{profile ? "Edit" : "Set up"} your doctor profile</CardTitle>
          <CardDescription>
            This information appears on your public profile and helps patients find you.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DoctorProfileForm
            specializations={specializations}
            profile={profile ? JSON.parse(JSON.stringify(profile)) : null}
          />
        </CardContent>
      </Card>
    </div>
  );
}
