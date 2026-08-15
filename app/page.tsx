import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Search, CalendarCheck, ShieldCheck, Sparkles } from "lucide-react";
import { siteConfig } from "@/lib/site";

const steps = [
  {
    icon: Search,
    title: "Search & Compare",
    description: "Browse verified doctors by specialization, city, and consultation mode.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Profiles",
    description: "Every doctor is reviewed and verified before appearing in the directory.",
  },
  {
    icon: CalendarCheck,
    title: "Book Instantly",
    description: "Pick a time slot that works for you and confirm your appointment in seconds.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col">
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/5 to-background">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" />
              AI-powered guidance, coming soon
            </span>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              {siteConfig.tagline}
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              {siteConfig.name} helps you navigate your health concerns and connects you with
              trusted, verified doctors — book an appointment in just a few clicks.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button size="lg" nativeButton={false} render={<Link href="/doctors" />}>
                Find a Doctor <ArrowRight className="size-4" />
              </Button>
              <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/register" />}>
                Create your account
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
          <p className="mt-3 text-muted-foreground">
            A simple, trustworthy path from concern to care.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {steps.map((step) => (
            <Card key={step.title} className="border-muted-foreground/10">
              <CardContent className="pt-2">
                <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <step.icon className="size-5" />
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">Are you a doctor?</h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Join {siteConfig.name} to reach more patients and manage your appointments in one
            place.
          </p>
          <Button className="mt-6" variant="outline" nativeButton={false} render={<Link href="/register" />}>
            Join as a doctor
          </Button>
        </div>
      </section>
    </div>
  );
}
