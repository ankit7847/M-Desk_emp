import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMe } from "@/auth/session";
import { fmtDate } from "@/lib/format";
import { Empty, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const initials = (n?: string) => (n ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

function Num({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt size={10} muted>{label}</Txt>
      <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: color ?? colors.text }}>{value.toFixed(2)}</Text>
    </View>
  );
}

// D-01 leave summary (balances come from /api/hr/me), pending request banner.
export default function LeaveSummary() {
  const me = useMe();
  const router = useRouter();
  const emp = me.employee!;
  const rows = me.leaveBalance?.rows ?? [];
  const pending = (emp.leaveRequests ?? []).filter((l) => l.status === "PENDING");
  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.avatar, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#fff", fontFamily: fonts.bold }}>{initials(emp.name)}</Text>
        </View>
        <View>
          <Txt bold size={15}>{emp.name}</Txt>
          <Txt size={11} muted>{[emp.code, emp.department?.name].filter(Boolean).join(" · ")}</Txt>
        </View>
      </View>

      {rows.length === 0 ? <Empty text="No leave types configured" /> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {rows.map((r, i) => {
          const pct = r.allowance > 0 ? Math.min(1, r.used / r.allowance) : 0;
          return (
            <View key={i} style={{ width: "48%", backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 }}>
              <Txt bold size={12}>{r.label ?? r.leaveType ?? r.type}</Txt>
              <View style={{ flexDirection: "row" }}>
                <Num label="Allowed" value={r.allowance} />
                <Num label="Used" value={r.used} />
                <Num label="Left" value={r.remaining} color={r.remaining <= 1 ? "#D97706" : colors.ok} />
              </View>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: "#E7EAE3" }}>
                <View style={{ width: `${pct * 100}%`, height: 4, borderRadius: 2, backgroundColor: colors.ok }} />
              </View>
            </View>
          );
        })}
      </View>

      {pending.length > 0 ? (
        <View onTouchEnd={() => router.push("/(app)/leave/history" as any)} style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.okBg, borderRadius: radius.md, borderWidth: 1, borderColor: "#CBE8D8", padding: 12 }}>
          <Ionicons name="hourglass-outline" size={18} color={colors.ok} />
          <View style={{ flex: 1 }}>
            <Txt bold size={12}>{pending.length} request{pending.length > 1 ? "s" : ""} pending</Txt>
            <Txt size={11} muted>{pending[0].leaveType} · {fmtDate(pending[0].startDate)}{emp.manager?.name ? ` · with ${emp.manager.name}` : ""}</Txt>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </View>
      ) : null}
    </Screen>
  );
}
