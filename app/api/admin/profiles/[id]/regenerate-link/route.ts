import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  generateAccessToken,
  getProfileById,
  saveProfile,
  StorageConfigError,
} from "@/lib/db/profiles";
import { assertSameOrigin } from "@/lib/security/origin";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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
  } catch (err) {
    if (err instanceof StorageConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to regenerate access token." },
      { status: 500 }
    );
  }
}
