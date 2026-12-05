import crypto from "crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  DuplicateSlugError,
  generateAccessToken,
  listProfiles,
  listReactions,
  saveProfile,
  StorageConfigError,
} from "@/lib/db/profiles";
import { BirthdayProfileSchema } from "@/lib/schema/profile";
import { assertSameOrigin } from "@/lib/security/origin";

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
    if (err instanceof StorageConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to load profiles." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const now = new Date().toISOString();

    // Always generate fresh server-side ID and access token on create
    const parsed = BirthdayProfileSchema.safeParse({
      ...body,
      id: crypto.randomUUID(),
      accessToken: generateAccessToken(),
      createdAt: now,
      updatedAt: now,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data." },
        { status: 400 }
      );
    }

    const saved = await saveProfile(parsed.data);
    return NextResponse.json({ profile: saved }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicateSlugError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof StorageConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to create profile." },
      { status: 400 }
    );
  }
}
