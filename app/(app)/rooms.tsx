import { ModuleStub } from "@/ui";

export default function Stub() {
  return <ModuleStub title="Rooms" screens="B-01..B-03" endpoints={["GET/POST /api/hr/rooms/*"]} />;
}
