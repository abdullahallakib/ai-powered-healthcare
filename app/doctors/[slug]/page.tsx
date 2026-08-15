import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDoctorBySlug } from "@/lib/data/doctors";
import { getDoctorReviews } from "@/lib/data/reviews";
import { ReviewsList } from "@/components/doctors/reviews-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BadgeCheck, MapPin, GraduationCap, Briefcase, Building2, Video, Star } from "lucide-react";
import { BookAppointment } from "@/components/doctors/book-appointment";

const modeLabel: Record<string, string> = {
  IN_PERSON: "In-person",
  ONLINE: "Online",
  BOTH: "In-person & Online",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doctor = await getDoctorBySlug(slug);
  if (!doctor) return { title: "Doctor not found" };
  return { title: `Dr. ${doctor.userId.name} — ${doctor.specialization.name}` };
}

export default async function DoctorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doctor = await getDoctorBySlug(slug);
  if (!doctor) notFound();

  const { reviews, total: totalReviews } = await getDoctorReviews(doctor._id);

  const initials = doctor.userId.name
    .split(" ")
    .map((p: string) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-start gap-4">
            <Avatar className="size-20">
              <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold">Dr. {doctor.userId.name}</h1>
                {doctor.verificationStatus === "VERIFIED" && (
                  <Badge className="gap-1">
                    <BadgeCheck className="size-3.5" />
                    Verified
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-muted-foreground">{doctor.specialization.name}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" /> {doctor.city}
                </span>
                <span className="flex items-center gap-1">
                  <Briefcase className="size-3.5" /> {doctor.experience} yrs experience
                </span>
                {doctor.rating > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="size-3.5 fill-current text-amber-500" /> {doctor.rating.toFixed(1)}{" "}
                    ({doctor.ratingCount})
                  </span>
                )}
              </div>
            </div>
          </div>

          {doctor.bio && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">About</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground leading-relaxed">
                {doctor.bio}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <GraduationCap className="size-4" /> Qualifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {doctor.qualifications.map((q: string) => (
                  <Badge key={q} variant="secondary" className="font-normal">
                    {q}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {(doctor.clinicName || doctor.clinicAddress) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="size-4" /> Clinic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-muted-foreground">
                {doctor.clinicName && <p className="font-medium text-foreground">{doctor.clinicName}</p>}
                {doctor.clinicAddress && <p>{doctor.clinicAddress}</p>}
              </CardContent>
            </Card>
          )}

          <ReviewsList reviews={reviews} total={totalReviews} />
        </div>

        <div>
          <Card className="sticky top-24">
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Consultation Fee</span>
                <span className="text-xl font-semibold">${doctor.consultationFee}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Mode</span>
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <Video className="size-3.5" />
                  {modeLabel[doctor.consultationMode]}
                </span>
              </div>
              <BookAppointment
                doctorId={doctor._id}
                doctorName={doctor.userId.name}
                consultationMode={doctor.consultationMode}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
