"use client";
import { createContext, useContext } from "react";
import type { Session } from "@/lib/session";

export const SessionCtx = createContext<Session | null>(null);
export function useSession() {
  return useContext(SessionCtx);
}
export function useIsAdmin() {
  return useContext(SessionCtx)?.role === "admin";
}
