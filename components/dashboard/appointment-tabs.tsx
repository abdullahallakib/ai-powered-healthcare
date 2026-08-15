"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export function AppointmentTabs({
  tabs,
  activeTab,
  children,
}: {
  tabs: { value: string; label: string }[];
  activeTab: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(value: unknown) {
    if (typeof value !== "string") return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <Tabs value={activeTab} onValueChange={handleChange}>
      <TabsList>
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={activeTab} className="mt-4">
        {children}
      </TabsContent>
    </Tabs>
  );
}
