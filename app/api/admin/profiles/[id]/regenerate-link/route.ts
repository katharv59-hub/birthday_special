import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  generateAccessToken,
  getProfileById,
  saveProfile,
} from "@/lib/db/profiles";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const existing = await getProfileById(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await saveProfile({
    ...existing,
    accessToken: generateAccessToken(),
    requireToken: true,
  });

  return NextResponse.json({ profile: updated });
}
