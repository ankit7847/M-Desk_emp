import type { Me, SessionInfo } from "@/api/types";

export type Area = "admin" | "hr" | "employee";

/** Which part of the app a signed-in user lands in. */
export function areaOf(session: SessionInfo, me: Me): Area {
  const role = String((session as any)?.role ?? session?.user?.role ?? "");
  if (role === "SUPER_ADMIN" || role === "ADMIN") return "admin";
  // TODO(api): backend should return isHr on /api/hr/me (hrCan(session, Action.EDIT)).
  if ((me as any)?.isHr === true) return "hr";
  return "employee";
}

export const areaGroup: Record<Area, string> = { admin: "(admin)", hr: "(hr)", employee: "(app)" };
export const areaHome: Record<Area, string> = { admin: "/(admin)/home", hr: "/(hr)/home", employee: "/(app)/home" };
