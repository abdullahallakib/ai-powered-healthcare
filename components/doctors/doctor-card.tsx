import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BadgeCheck, MapPin, Star, Video, Building2 } from "lucide-react";
import type { SerializedDoctor } from "@/lib/types";

const modeLabel: Record<string, string> = {
  IN_PERSON: "In-person",
  ONLINE: "Online",
  BOTH: "In-person & Online",
};

const modeIcon: Record<string, typeof Building2> = {
  IN_PERSON: Building2,
  ONLINE: Video,
  BOTH: Video,
};

export function DoctorCard({ doctor }: { doctor: SerializedDoctor }) {
  const ModeIcon = modeIcon[doctor.consultationMode] ?? Building2;
  const initials = doctor.userId.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Link href={`/doctors/${doctor.slug}`}>
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <Avatar className="size-12">
              <AvatarFallback className="bg-primary/10 text-primary font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="font-semibold truncate">Dr. {doctor.userId.name}</h3>
                {doctor.verificationStatus === "VERIFIED" && (
                  <BadgeCheck className="size-4 shrink-0 text-primary" />
                )}
              </div>
              <p className="text-sm text-muted-foreground truncate">
                {doctor.specialization.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary" className="gap-1 font-normal">
              <MapPin className="size-3" />
              {doctor.city}
            </Badge>
            <Badge variant="secondary" className="gap-1 font-normal">
              <ModeIcon className="size-3" />
              {modeLabel[doctor.consultationMode]}
            </Badge>
            {doctor.rating > 0 && (
              <Badge variant="secondary" className="gap-1 font-normal">
                <Star className="size-3 fill-current" />
                {doctor.rating.toFixed(1)}
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between border-t pt-3 text-sm">
            <span className="text-muted-foreground">{doctor.experience} yrs experience</span>
            <span className="font-semibold">${doctor.consultationFee}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
