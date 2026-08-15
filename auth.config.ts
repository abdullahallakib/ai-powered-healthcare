import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/lib/constants";

export const authConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as { id: string; role: Role; avatar?: string | null };
        token.id = u.id;
        token.role = u.role;
        token.avatar = u.avatar;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.avatar = token.avatar;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
