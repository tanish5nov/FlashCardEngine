import { NextResponse } from "next/server";
import { z } from "zod";
import { USER_COOKIE } from "@/lib/constants";
import { connectToDatabase } from "@/lib/db";
import { UserModel } from "@/models/User";

const schema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email(),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    await connectToDatabase();

    const existing = await UserModel.findOne({ email: body.email.toLowerCase() });
    const user =
      existing ??
      (await UserModel.create({
        name: body.name,
        email: body.email.toLowerCase(),
      }));

    user.lastSeenAt = new Date();
    await user.save();

    const response = NextResponse.json({ ok: true, userId: String(user._id) });
    response.cookies.set(USER_COOKIE, String(user._id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create workspace.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
