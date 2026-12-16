// Sessions par cookie. La base ne garde que l'empreinte du jeton.

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { ACCOUNTS } from "../features";
import { addSession, removeSession, sessionUser, type User } from "./db";

const COOKIE = "rc_session";
const DAYS = 30;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export async function currentUser(): Promise<User | null> {
  if (!ACCOUNTS) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  return (token && (await sessionUser(digest(token)))) || null;
}

export async function openSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + DAYS * 86_400_000);
  await addSession(digest(token), userId, expires.getTime());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires });
}

export async function closeSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await removeSession(digest(token));
  jar.delete(COOKIE);
}
