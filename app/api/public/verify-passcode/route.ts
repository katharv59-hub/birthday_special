import { NextResponse } from "next/server";
import { z } from "zod";
import { getProfileBySlug } from "@/lib/db/profiles";

const VerifySchema = z.object({
  slug: z.string().min(1),
  answer: z.string().trim().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const profile = await getProfileBySlug(parsed.data.slug);
    if (!profile || !profile.passcodeAnswer) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    const expected = profile.passcodeAnswer.trim().toLowerCase();
    const actual = parsed.data.answer.trim().toLowerCase();
    if (expected !== actual) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
