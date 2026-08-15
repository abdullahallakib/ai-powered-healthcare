import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Star, MessageSquareText } from "lucide-react";

type Review = {
  _id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  patientId: { name: string; avatar?: string } | string;
};

export function ReviewsList({ reviews, total }: { reviews: Review[]; total: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <MessageSquareText className="size-4" /> Patient Reviews
          {total > 0 && <span className="text-sm font-normal text-muted-foreground">({total})</span>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {reviews.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title="No reviews yet"
            description="Reviews appear here once patients complete an appointment and share feedback."
          />
        ) : (
          <div className="space-y-5">
            {reviews.map((review) => {
              const patient = typeof review.patientId === "string" ? null : review.patientId;
              const name = patient?.name ?? "Patient";
              const initials = name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();
              return (
                <div key={review._id} className="flex gap-3 border-b pb-5 last:border-b-0 last:pb-0">
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-sm">{name}</p>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {new Date(review.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <div className="mt-1 flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={
                            i < review.rating
                              ? "size-3.5 fill-amber-500 text-amber-500"
                              : "size-3.5 text-muted-foreground"
                          }
                        />
                      ))}
                    </div>
                    {review.comment && (
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
