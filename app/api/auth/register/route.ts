import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/models/User";
import { registerSchema } from "@/lib/validations/auth";
import { ok, fail, ApiError, handleApiError } from "@/lib/api/response";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { getClientIp } from "@/lib/api/client-ip";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`register:${ip}`, 10, 10 * 60 * 1000)) {
      return fail("Too many registration attempts. Please try again later.", 429);
    }

    const body = await req.json();
    const data = registerSchema.parse(body);

    await connectDB();

    const existing = await User.findOne({ email: data.email });
    if (existing) {
      throw new ApiError("An account with this email already exists", 409);
    }

    const hashed = await bcrypt.hash(data.password, 12);

    const user = await User.create({
      name: data.name,
      email: data.email,
      password: hashed,
      role: data.role,
      phone: data.phone || undefined,
    });

    return ok(
      {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
      201,
    );
  } catch (err) {
    return handleApiError(err);
  }
}
