import { NextRequest } from "next/server";
import path from "node:path";
import fs from "node:fs/promises";

export async function GET(_req: NextRequest) {
  const dir = path.join(process.cwd(), "public", "sfx", "shoot sfx");
  try {
    const files = await fs.readdir(dir);
    const mp3s = files.filter((f) => f.toLowerCase().endsWith(".mp3"));
    const base = "/sfx/" + encodeURIComponent("shoot sfx") + "/";
    const urls = mp3s.map((f) => base + encodeURIComponent(f));
    return new Response(JSON.stringify({ files: urls }), {
      headers: { "content-type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ files: [] }), {
      headers: { "content-type": "application/json" },
    });
  }
}

