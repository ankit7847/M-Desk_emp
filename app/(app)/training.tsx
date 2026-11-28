import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Training" screens="G-01..G-03" endpoints={["GET /api/hr/training/*"]} />;
}
