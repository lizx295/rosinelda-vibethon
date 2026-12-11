import { SignJWT, jwtVerify } from "jose";

export type Role = "admin" | "cajero";
export type Session = { uid: number; name: string; username: string; role: Role };

export const SESSION_COOKIE = "rosinelda_session";

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("Falta AUTH_SECRET");
  return new TextEncoder().encode(s ?? "dev-secret-rosinelda-solo-local");
}

export async function signSession(s: Session): Promise<string> {
  return new SignJWT({ ...s }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("12h").sign(secret());
}

export async function verifySession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { uid: Number(payload.uid), name: String(payload.name), username: String(payload.username), role: payload.role as Role };
  } catch {
    return null;
  }
}
