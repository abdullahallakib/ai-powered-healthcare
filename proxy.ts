import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { ROLES } from "@/lib/constants";

const { auth } = NextAuth(authConfig);

const roleHome: Record<string, string> = {
  [ROLES.PATIENT]: "/dashboard",
  [ROLES.DOCTOR]: "/doctor/dashboard",
  [ROLES.ADMIN]: "/admin",
};

export default auth(function proxy(req) {
  const { nextUrl } = req;
  const user = req.auth?.user;
  const path = nextUrl.pathname;

  const isPatientRoute =
    path.startsWith("/dashboard") || path.startsWith("/ai-assistant") || path.startsWith("/health-documents");
  // "/doctor/" (with trailing slash) so this doesn't also match the public "/doctors" listing.
  const isDoctorRoute = path.startsWith("/doctor/");
  const isAdminRoute = path.startsWith("/admin");
  const isProtected = isPatientRoute || isDoctorRoute || isAdminRoute;

  if (!isProtected) return NextResponse.next();

  if (!user) {
    const loginUrl = new URL("/login", nextUrl);
    loginUrl.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminRoute && user.role !== ROLES.ADMIN) {
    return NextResponse.redirect(new URL(roleHome[user.role] ?? "/", nextUrl));
  }
  if (isDoctorRoute && user.role !== ROLES.DOCTOR) {
    return NextResponse.redirect(new URL(roleHome[user.role] ?? "/", nextUrl));
  }
  if (isPatientRoute && user.role !== ROLES.PATIENT) {
    return NextResponse.redirect(new URL(roleHome[user.role] ?? "/", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/doctor/:path*",
    "/admin/:path*",
    "/ai-assistant/:path*",
    "/health-documents/:path*",
  ],
};
