import crypto from "crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  generateAccessToken,
  listProfiles,
  listReactions,
  saveProfile,
} from "@/lib/db/profiles";
import { BirthdayProfileSchema } from "@/lib/schema/profile";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [profiles, reactions] = await Promise.all([
      listProfiles(),
      listReactions(),
    ]);
    return NextResponse.json({ profiles, reactions });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load profiles" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const parsed = BirthdayProfileSchema.safeParse({
      ...body,
      id: typeof body.id === "string" && body.id ? body.id : crypto.randomUUID(),
      accessToken:
        typeof body.accessToken === "string" && body.accessToken.length >= 6
          ? body.accessToken
          : generateAccessToken(),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const saved = await saveProfile(parsed.data);
    return NextResponse.json({ profile: saved }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create profile" },
      { status: 400 }
    );
  }
}
