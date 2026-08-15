import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ROLES } from "@/lib/constants";
import { roleHome } from "@/lib/site";
import { AiAssistantClient } from "@/components/ai/ai-assistant-client";

export const metadata: Metadata = { title: "AI Health Assistant" };

export default async function AiAssistantPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/ai-assistant");
  }
  if (session.user.role !== ROLES.PATIENT) {
    redirect(roleHome[session.user.role] ?? "/");
  }

  return <AiAssistantClient />;
}
