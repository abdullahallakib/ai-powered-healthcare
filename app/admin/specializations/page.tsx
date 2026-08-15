import type { Metadata } from "next";
import { getSpecializations } from "@/lib/data/specializations";
import { SpecializationsManager } from "@/components/admin/specializations-manager";
export const dynamic = "force-dynamic";


export const metadata: Metadata = { title: "Admin — Specializations" };

export default async function AdminSpecializationsPage() {
  const specializations = await getSpecializations();
  return <SpecializationsManager specializations={specializations} />;
}
