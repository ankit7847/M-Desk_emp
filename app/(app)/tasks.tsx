import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Tasks" screens="T-01..T-04" endpoints={["GET /api/hr/tasks", "PATCH /api/hr/tasks/:id"]} />;
}
