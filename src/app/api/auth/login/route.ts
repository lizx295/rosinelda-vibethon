import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { one } from "@/lib/db";
import { ApiError, body, handle } from "@/lib/api";
import { SESSION_COOKIE, signSession, type Role } from "@/lib/session";

export const POST = handle(async (req) => {
  const { username, password } = await body<{ username?: string; password?: string }>(req);
  if (!username || !password) throw new ApiError(400, "Escribe tu usuario y contraseña.");
  const u = await one<{ id: number; name: string; username: string; role: Role; password_hash: string; active: number }>(
    "SELECT id, name, username, role, password_hash, active FROM users WHERE username = ?",
    [username.trim().toLowerCase()],
  );
  if (!u || !u.active || !bcrypt.compareSync(password, u.password_hash)) throw new ApiError(401, "Usuario o contraseña incorrectos.");
  const token = await signSession({ uid: Number(u.id), name: u.name, username: u.username, role: u.role });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 12 });
  return { user: { name: u.name, username: u.username, role: u.role } };
});
