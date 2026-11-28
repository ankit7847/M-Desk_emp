import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Documents & Letters" screens="D-01..D-03" endpoints={["GET /api/hr/me/documents", "GET /api/hr/letters/:id/pdf"]} />;
}
