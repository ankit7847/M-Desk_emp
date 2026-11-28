import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Policies" screens="Y-01..Y-03" endpoints={["GET /api/hr/me/policies", "POST /api/hr/me/policies/:id/acknowledge"]} />;
}
