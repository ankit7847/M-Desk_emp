import { useCallback } from "react";
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/api/client";
import type { ClockState } from "@/api/types";
import { useMe, useSession } from "@/auth/session";
import { useLoad } from "@/lib/useLoad";
import { clockSummary, isClockedIn } from "@/lib/clock";
import { Button, Card, ErrorBox, IconBubble, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

type IconName = keyof typeof Ionicons.glyphMap;
type Tint = readonly [string, string];

// B-01 module grid, B-02 today and what needs you.
const TILES: readonly (readonly [string, string, IconName, Tint])[] = [
  ["Attendance", "attendance", "checkmark-done-outline", tints.green], ["Leave", "leave", "calendar-outline", tints.blue], ["Claims", "claims", "receipt-outline", tints.purple],
  ["Payroll", "payroll", "wallet-outline", tints.green], ["Income Tax", "tax", "business-outline", tints.amber], ["HR Documents", "documents", "folder-open-outline", tints.green],
  ["Company Policies", "policies", "shield-checkmark-outline", tints.green], ["Edit Profile", "profile", "people-outline", tints.blue], ["Meeting Room Booking", "rooms", "desktop-outline", tints.purple],
  ["Training Schedule", "training", "school-outline", tints.amber], ["Feedback", "feedback", "chatbox-outline", tints.red], ["My Tasks", "tasks", "list-outline", tints.green],
];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const initials = (n?: string) => (n ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

function TimeBox({ label, value, on }: { label: string; value: string; on?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: on ? colors.okBg : "#F3F4F0", borderRadius: radius.md, borderWidth: 1, borderColor: on ? "#CBE8D8" : colors.border, paddingVertical: 8, alignItems: "center" }}>
      <Txt size={10} muted>{label}</Txt>
      <Txt size={17} bold>{value}</Txt>
    </View>
  );
}

function PendingRow({ icon, tint, text, onPress }: { icon: IconName; tint: Tint; text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 }}>
      <IconBubble icon={icon} tint={tint} size={38} />
      <View style={{ flex: 1 }}><Txt bold>{text}</Txt></View>
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );
}

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const { refresh, signOut } = useSession();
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
  const clockedIn = data ? isClockedIn(data.clock) : false;
  const pendingPolicies = (emp.policyAssignments ?? []).filter((p) => !p.acknowledgedAt);
  const today = new Date().toISOString().slice(0, 10);
  const nextHoliday = (me.holidays ?? []).find((h) => h.date >= today);
  const unread = data?.unread ?? 0;
  const go = (r: string) => router.push(`/(app)/${r}` as any);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => { refresh().catch(() => {}); reload(); }} />}
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      {/* green header */}
      <View style={{ backgroundColor: colors.primary, paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 18, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
            <Image source={require("../../assets/logo.png")} style={{ width: 22, height: 22 }} resizeMode="contain" />
            <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.primary, letterSpacing: 0.3 }}>M-DESK</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Pressable onPress={() => go("notifications")} hitSlop={8}>
              <Ionicons name="notifications-outline" size={22} color="#fff" />
              {unread > 0 ? (
                <View style={{ position: "absolute", top: -5, right: -6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: "#E5484D", alignItems: "center", justifyContent: "center", paddingHorizontal: 3 }}>
                  <Text style={{ color: "#fff", fontSize: 9, fontFamily: fonts.bold }}>{unread}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable onPress={() => go("profile")} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.avatar, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 11 }}>{initials(emp.name)}</Text>
            </Pressable>
          </View>
        </View>
        <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 20 }}>Hello, {emp.name}!</Text>
        <Text style={{ color: "#BFD9CB", fontFamily: fonts.regular, fontSize: 12 }}>{["M-DESK", emp.department?.name].filter(Boolean).join(" · ")}</Text>
        {clockedIn ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.14)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginTop: 8 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#5BE49B" }} />
            <Text style={{ color: "#fff", fontFamily: fonts.medium, fontSize: 11 }}>Clocked in {sum?.in}{sum?.worked ? ` · ${sum.worked}` : ""}</Text>
          </View>
        ) : null}
      </View>

      <View style={{ padding: 16, gap: 14 }}>
        <ErrorBox message={error} />

        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt bold>Today</Txt>
            {clockedIn ? <View style={{ backgroundColor: colors.okBg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}><Txt size={11} bold color={colors.ok}>Present</Txt></View> : null}
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TimeBox label="In" value={sum?.in ?? "--:--"} on={!!sum?.in} />
            <TimeBox label="Out" value={sum?.out ?? "--:--"} on={!!sum?.out} />
            <TimeBox label="Worked" value={sum?.worked ?? "--"} />
          </View>
          <Button title={clockedIn ? "Clock out" : "Clock in"} icon={clockedIn ? "log-out-outline" : "log-in-outline"} variant={clockedIn ? "danger" : "primary"} onPress={() => go("attendance")} />
        </Card>

        {pendingPolicies.length > 0 ? (
          <Card style={{ paddingVertical: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
              <Txt bold>Pending for you</Txt>
              <Txt size={12} bold color={colors.primary}>{pendingPolicies.length}</Txt>
            </View>
            <PendingRow icon="shield-checkmark-outline" tint={tints.amber} text={`Acknowledge ${pendingPolicies.length} polic${pendingPolicies.length === 1 ? "y" : "ies"}`} onPress={() => go("policies")} />
          </Card>
        ) : null}

        {nextHoliday ? (
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 }}>
            <View style={{ alignItems: "center", width: 36 }}>
              <Txt size={18} bold>{Number(nextHoliday.date.slice(8, 10))}</Txt>
              <Txt size={9} muted>{MONTHS[Number(nextHoliday.date.slice(5, 7)) - 1]}</Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt bold size={13}>{nextHoliday.name}</Txt>
              <Txt size={11} muted>Public holiday</Txt>
            </View>
          </Card>
        ) : null}

        <Text style={{ textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.text, marginTop: 4 }}>What do you want to do today?</Text>
        <View style={{ gap: 10 }}>
          {[0, 3, 6, 9].map((start) => (
            <View key={start} style={{ flexDirection: "row", gap: 10 }}>
              {TILES.slice(start, start + 3).map(([label, route, icon, tint]) => (
                <Pressable
                  key={route}
                  onPress={() => go(route)}
                  style={{ flex: 1, minHeight: 92, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", paddingVertical: 12, paddingHorizontal: 4, gap: 8 }}
                >
                  <IconBubble icon={icon} tint={tint} size={38} />
                  <Text style={{ fontFamily: fonts.medium, fontSize: 11, textAlign: "center", color: colors.text }}>{label}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
        <Button title="Sign out" variant="outline" icon="log-out-outline" onPress={() => { signOut(); }} />
      </View>
    </ScrollView>
  );
}
