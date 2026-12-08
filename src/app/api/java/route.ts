import { runJava, testJava } from "@/lib/java/engine";
import type { TestCase } from "@/lib/types";

export const runtime = "nodejs";

interface Body {
  mode: "run" | "test";
  code: string;
  stdin?: string;
  tests?: TestCase[];
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON invalide" }, { status: 400 });
  }
  if (typeof body.code !== "string" || body.code.length > 100_000) {
    return Response.json({ error: "Code manquant ou trop long" }, { status: 400 });
  }
  if (body.mode === "test") {
    const tests = Array.isArray(body.tests) ? body.tests.slice(0, 60) : [];
    return Response.json(await testJava(body.code, tests));
  }
  return Response.json(await runJava(body.code, body.stdin ?? ""));
}
