import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Profile" screens="U-01..U-03" endpoints={["GET /api/hr/me", "POST /api/auth/logout", "POST /api/auth/change-password"]} />;
}
