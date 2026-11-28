import { ModuleStub } from "@/ui";

// C-08. Needs a shift roster API for non-general shifts (GAP-03). Today: single shift GS 09:30-18:30.
export default function Schedule() {
  return <ModuleStub title="Schedule · this week" screens="C-08 (design p.09)" endpoints={["GET /api/hr/me/clock?month=", "POST /api/hr/me/clock/verify-start (shift)"]} />;
}
