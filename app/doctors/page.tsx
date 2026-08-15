import type { Metadata } from "next";
import { searchDoctors, getCities } from "@/lib/data/doctors";
import { getSpecializations } from "@/lib/data/specializations";
import { DoctorFilters } from "@/components/doctors/doctor-filters";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { UserSearch } from "lucide-react";
import type { SerializedDoctor } from "@/lib/types";

export const metadata: Metadata = {
  title: "Find Doctors",
};

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; specialization?: string; city?: string; page?: string }>;
}) {
  const params = await searchParams;
  const [{ doctors, total, page, pages }, specializations, cities] = await Promise.all([
    searchDoctors({
      q: params.q,
      specialization: params.specialization,
      city: params.city,
      page: params.page ? Number(params.page) : 1,
    }),
    getSpecializations(),
    getCities(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Find a Doctor</h1>
        <p className="mt-2 text-muted-foreground">
          {total} verified doctor{total === 1 ? "" : "s"} available
        </p>
      </div>

      <DoctorFilters specializations={specializations} cities={cities} />

      <div className="mt-8">
        {doctors.length === 0 ? (
          <EmptyState
            icon={UserSearch}
            title="No doctors found"
            description="Try adjusting your search or filters to find more results."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doctor: SerializedDoctor) => (
              <DoctorCard key={doctor._id} doctor={doctor} />
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <Pagination page={page} pages={pages} />
      </div>
    </div>
  );
}
