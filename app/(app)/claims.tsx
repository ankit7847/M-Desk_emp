import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Claims" screens="R-01..R-05" endpoints={["GET /api/hr/claims", "POST /api/hr/claims (multipart receipt)"]} />;
}
