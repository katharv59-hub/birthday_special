import fs from "fs/promises";
import { NextResponse } from "next/server";
import { readLocalAudioStats } from "@/lib/audio/audioStorage";
import { isSupabaseConfigured } from "@/lib/db/supabaseAdmin";

interface RouteContext {
  params: Promise<{ key: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  if (
    isSupabaseConfigured() ||
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1"
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { key } = await context.params;
  const info = await readLocalAudioStats(decodeURIComponent(key));
  if (!info) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rangeHeader = request.headers.get("range");
  const fileBuffer = await fs.readFile(info.fullPath);

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.slice(6).split("-");
    const start = Math.max(0, Number.parseInt(startStr || "0", 10) || 0);
    const end = Math.min(
      info.size - 1,
      endStr ? Number.parseInt(endStr, 10) : info.size - 1
    );
    if (start > end || start >= info.size) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${info.size}` },
      });
    }
    const chunk = fileBuffer.subarray(start, end + 1);
    return new NextResponse(chunk, {
      status: 206,
      headers: {
        "Content-Type": info.contentType,
        "Content-Range": `bytes ${start}-${end}/${info.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(chunk.byteLength),
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": info.contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(info.size),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
