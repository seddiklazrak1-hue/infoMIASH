import { closeSession } from "@/lib/server/auth";
import { readBody } from "@/lib/server/http";

export async function POST(request: Request) {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  await closeSession();
  return Response.json(null);
}
