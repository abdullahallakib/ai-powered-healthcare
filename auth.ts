import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/models/User";
import { loginSchema } from "@/lib/validations/auth";
import { authConfig } from "@/auth.config";
import { checkRateLimit } from "@/lib/api/rate-limit";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // Cap login attempts per email to slow down credential brute-forcing.
        if (!checkRateLimit(`login:${parsed.data.email}`, 10, 15 * 60 * 1000)) {
          return null;
        }

        await connectDB();
        const user = await User.findOne({ email: parsed.data.email }).select("+password");
        if (!user || !user.password) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.password);
        if (!valid) return null;

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar ?? null,
        };
      },
    }),
  ],
});
