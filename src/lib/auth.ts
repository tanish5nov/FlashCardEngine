import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { USER_COOKIE } from "@/lib/constants";
import { connectToDatabase } from "@/lib/db";
import { UserModel } from "@/models/User";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get(USER_COOKIE)?.value;

  if (!userId) {
    return null;
  }

  await connectToDatabase();
  return UserModel.findById(userId).lean();
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/welcome");
  }

  return user;
}
