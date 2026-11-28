import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Tax & Declarations" screens="X-01..X-03" endpoints={["GET /api/hr/me/tax"]} />;
}
