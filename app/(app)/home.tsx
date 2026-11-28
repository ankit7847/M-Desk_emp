import { useCallback } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import type { ClockState, Notification } from "@/api/types";
import { useMe, useSession } from "@/auth/session";
import { useLoad } from "@/lib/useLoad";
import { clockSummary } from "@/lib/clock";
import { Card, Chip, ErrorBox, Row, Screen, Txt } from "@/ui";
import { colors, radius } from "@/ui/theme";
import { fmtDate } from "@/lib/format";

const TILES = [
  ["Attendance", "attendance"], ["Leave", "leave"], ["Claims", "claims"],
  ["Payroll", "payroll"], ["Income Tax", "tax"], ["HR Documents", "documents"],
  ["Company Policies", "policies"], ["Edit Profile", "profile"], ["Meeting Rooms", "rooms"],
  ["Training", "training"], ["Feedback", "feedback"], ["My Tasks", "tasks"],
] as const;

// B-01 module grid, B-02 today and what needs you.
export default function Home() {
  const router = useRouter();
  const me = useMe();
  const { refresh } = useSession();
  const emp = me.employee!;

  const load = useCallback(async () => {
    const [clock, unread] = await Promise.all([
      api<ClockState>("/api/hr/me/clock"),
      api<{ count?: number; unread?: number }>("/api/notifications/unread").catch(() => ({ count: 0 })),
    ]);
    return { clock, unread: (unread as any).count ?? (unread as any).unread ?? 0 };
  }, []);
  const { data, error, loading, reload } = useLoad(load);
  const sum = data ? clockSummary(data.clock) : null;
  const pendingPolicies = (emp.policyAssignments ?? []).filter((p) => !p.acknowledgedAt);
  const nextHoliday = (me.holidays ?? []).find((h) => h.date >= new Date().toISOString().slice(0, 10));

  return (
    <Screen onRefresh={() => { refresh().catch(() => {}); reload(); }} refreshing={loading}>
      <Row>
        <View>
          <Txt bold size={20}>Hello, {emp.name}</Txt>
          <Txt muted size={12}>{[emp.position?.title, emp.department?.name].filter(Boolean).join(" · ")}</Txt>
        </View>
        <Pressable onPress={() => router.push("/(app)/notifications")}>
          <Chip label={`🔔 ${data?.unread ?? 0}`} tone={data?.unread ? "danger" : "muted"} />
        </Pressable>
      </Row>

      <ErrorBox message={error} />

      <Card>
        <Txt bold>Today</Txt>
        <Row>
          <Txt>In {sum?.in ?? "--:--"}</Txt>
          <Txt>Out {sum?.out ?? "--:--"}</Txt>
          <Txt>Worked {sum?.worked ?? "--"}</Txt>
        </Row>
        <Pressable onPress={() => router.push("/(app)/attendance")} style={{ backgroundColor: colors.primary, padding: 12, borderRadius: radius.md, alignItems: "center" }}>
          <Txt bold color="#fff">{sum?.in && !sum?.out ? "Clock out" : "Clock in"}</Txt>
        </Pressable>
      </Card>

      {pendingPolicies.length > 0 ? (
        <Card>
          <Txt bold>Pending for you</Txt>
          <Pressable onPress={() => router.push("/(app)/policies")}>
            <Txt>Acknowledge {pendingPolicies.length} polic{pendingPolicies.length === 1 ? "y" : "ies"}</Txt>
          </Pressable>
        </Card>
      ) : null}

      {nextHoliday ? (
        <Card>
          <Txt muted size={12}>Next holiday</Txt>
          <Txt bold>{nextHoliday.name} · {fmtDate(nextHoliday.date)}</Txt>
        </Card>
      ) : null}

      <Txt bold style={{ marginTop: 8 }}>What do you want to do today?</Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {TILES.map(([label, route]) => (
          <Pressable
            key={route}
            onPress={() => router.push(`/(app)/${route}` as any)}
            style={{ width: "31%", aspectRatio: 1, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", padding: 6 }}
          >
            <Txt size={12} bold style={{ textAlign: "center" }}>{label}</Txt>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
