import { handle, requireRole } from "@/lib/api";

export const GET = handle(async () => ({ user: await requireRole() }));
