import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMe } from "@/auth/session";
import { fmtDate, todayIST } from "@/lib/format";
import { Empty, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const BLUE = "#3E6FD1";
const YELLOW = "#EEB300";
const TRACK = "#E7EAE3";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const p2 = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const statusColor = (s?: string) => {
  const u = (s || "").toUpperCase();
  if (/APPROV/.test(u)) return colors.ok;
  if (/REJECT|CANCEL|DECLIN/.test(u)) return colors.danger;
  return "#0F4D34"; // pending / other
};

const initials = (n?: string) => (n ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
const nameOf = (v: any): string => (typeof v === "string" ? v : v?.name ?? v?.title ?? v?.legalName ?? "");
const findCompany = (obj: any): string => {
  if (!obj || typeof obj !== "object") return "";
  for (const k of Object.keys(obj)) {
    if (/(id|code)$/i.test(k)) continue;
    if (/(company|organi[sz]ation|employer|firm)/i.test(k)) {
      const n = nameOf(obj[k]).trim();
      if (n.length > 1) return n;
    }
  }
  return "";
};

function Num({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt size={11} muted>{label}</Txt>
      <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: color ?? BLUE }}>{value.toFixed(2)}</Text>
    </View>
  );
}

// D-01 leave summary (balances come from /api/hr/me), pending request banner, holiday calendar.
export default function LeaveSummary() {
  const me = useMe();
  const router = useRouter();
  const emp: any = me.employee ?? {};
  const allRows = me.leaveBalance?.rows ?? [];
  // Always show exactly these four leave types, in this order; drop anything else the API
  // returns, and fall back to a default card when the API has no matching row.
  const labelOf = (r: any) => String(r?.label ?? r?.leaveType ?? r?.type ?? "");
  const WANT = [
    { re: /earn|eared|annual|privilege|^pl$|^el$/i, label: "Earned Leave", allowance: 0 },
    { re: /sick|medical|^sl$/i, label: "Sick Leave", allowance: 0 },
    { re: /casual|causal|^cl$/i, label: "Casual Leave", allowance: 0 },
  ];
  const rows = WANT.map((w) => allRows.find((r) => w.re.test(labelOf(r))) ?? { label: w.label, allowance: w.allowance, used: 0, pending: 0, remaining: w.allowance });
  const holidays = (me.holidays ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const pending = (emp.leaveRequests ?? []).filter((l: any) => l.status === "PENDING");
  const company = findCompany(emp) || findCompany(me) || emp.department?.name || "";
  const role = String(emp.position?.title ?? emp.stage ?? emp.department?.name ?? "").toUpperCase();
  const [tab, setTab] = useState<"balances" | "calendar">("balances");

  return (
    <Screen>
      {/* profile header */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.avatar, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 16 }}>{initials(emp.name)}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt bold size={16}>{emp.name}</Txt>
          <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            {emp.code ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Ionicons name="id-card-outline" size={13} color={colors.muted} />
                <Txt size={11} muted>{emp.code}</Txt>
              </View>
            ) : null}
            {company ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 1 }}>
                <Ionicons name="business-outline" size={13} color={colors.muted} />
                <Txt size={11} muted>{company}</Txt>
              </View>
            ) : null}
          </View>
          {role ? (
            <View style={{ alignSelf: "flex-start", backgroundColor: colors.text, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ color: "#fff", fontFamily: fonts.semibold, fontSize: 10 }}>{role}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* tab toggle */}
      <View style={{ flexDirection: "row", backgroundColor: "#EFEFE9", borderRadius: radius.md, padding: 4 }}>
        {(["balances", "calendar"] as const).map((t) => {
          const on = tab === t;
          return (
            <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, backgroundColor: on ? colors.primary : "transparent", borderRadius: radius.sm, paddingVertical: 9, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? "#fff" : colors.muted }}>{t === "balances" ? "Leave Balances" : "Leave Calendar"}</Text>
            </Pressable>
          );
        })}
      </View>

      {tab === "balances" ? (
        <>
          {rows.length === 0 ? <Empty text="No leave types configured" /> : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {rows.map((r, i) => {
              const pct = r.allowance > 0 ? Math.min(1, r.used / r.allowance) : 0;
              const label = r.label ?? r.leaveType ?? r.type ?? "Leave";
              return (
                <Pressable
                  key={i}
                  onPress={() => router.push({ pathname: "/(app)/leave-balance", params: { label, eligible: String(r.allowance), taken: String(r.used), balance: String(r.remaining) } })}
                  style={{ width: "48%", backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 12 }}
                >
                  <Txt bold size={14}>{label}</Txt>
                  <View style={{ flexDirection: "row" }}>
                    <Num label="Eligible" value={r.allowance} />
                    <Num label="Taken" value={r.used} />
                    <Num label="Balance" value={r.remaining} />
                  </View>
                  <View style={{ height: 9, borderRadius: 999, backgroundColor: TRACK, overflow: "hidden" }}>
                    <View style={{ width: `${pct * 100}%`, height: 9, borderRadius: 999, backgroundColor: YELLOW }} />
                  </View>
                </Pressable>
              );
            })}
          </View>

          {pending.length > 0 ? (
            <Pressable onPress={() => router.push("/(app)/leave/history" as any)} style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.okBg, borderRadius: radius.md, borderWidth: 1, borderColor: "#CBE8D8", padding: 12 }}>
              <Ionicons name="hourglass-outline" size={18} color={colors.ok} />
              <View style={{ flex: 1 }}>
                <Txt bold size={12}>{pending.length} request{pending.length > 1 ? "s" : ""} pending</Txt>
                <Txt size={11} muted>{pending[0].leaveType} · {fmtDate(pending[0].startDate)}{emp.manager?.name ? ` · with ${emp.manager.name}` : ""}</Txt>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </Pressable>
          ) : null}
        </>
      ) : (
        <LeaveCalendar holidays={holidays} leaveReqs={emp.leaveRequests ?? []} />
      )}
    </Screen>
  );
}

// Month grid for the Leave Calendar tab. Days inside a leave request are bordered by status,
// holidays get a gold border, today is filled; tapping a day lists its leave applications.
function LeaveCalendar({ holidays, leaveReqs }: { holidays: any[]; leaveReqs: any[] }) {
  const todayISO = todayIST();
  const [cursor, setCursor] = useState(() => ({ y: Number(todayISO.slice(0, 4)), m: Number(todayISO.slice(5, 7)) - 1 }));
  const [selected, setSelected] = useState(todayISO);

  const leavesOn = (iso: string) => leaveReqs.filter((l) => {
    const s = String(l.startDate ?? "").slice(0, 10);
    const e = String(l.endDate ?? l.startDate ?? "").slice(0, 10);
    return s && iso >= s && iso <= e;
  });
  const holidayOn = (iso: string) => holidays.find((h) => String(h.date).slice(0, 10) === iso);

  const prev = () => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }));
  const next = () => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }));

  const startWd = new Date(cursor.y, cursor.m, 1).getDay();
  const dim = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const total = Math.ceil((startWd + dim) / 7) * 7;
  const gridStart = new Date(cursor.y, cursor.m, 1 - startWd);
  const cells = Array.from({ length: total }, (_, i) => { const d = new Date(gridStart); d.setDate(gridStart.getDate() + i); return d; });

  const dayLeaves = leavesOn(selected);
  const dayHoliday = holidayOn(selected);

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 24, color: colors.text }}>{MONTHS[cursor.m]} {cursor.y}</Text>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <Pressable onPress={prev} hitSlop={10}><Ionicons name="chevron-back" size={20} color={colors.text} /></Pressable>
          <Pressable onPress={next} hitSlop={10}><Ionicons name="chevron-forward" size={20} color={colors.text} /></Pressable>
        </View>
      </View>

      <View style={{ flexDirection: "row" }}>
        {WD.map((d) => (
          <View key={d} style={{ width: `${100 / 7}%`, alignItems: "center" }}>
            <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 12, color: colors.muted }}>{d}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {cells.map((d) => {
          const iso = isoOf(d);
          const inMonth = d.getMonth() === cursor.m;
          const isToday = iso === todayISO;
          const isSel = iso === selected;
          const lv = leavesOn(iso)[0];
          const hol = holidayOn(iso);
          let bg = inMonth ? "#F1F2ED" : "transparent";
          let fg = inMonth ? colors.text : "#C7C9C2";
          let border = "transparent";
          let bw = 0;
          if (lv) { border = statusColor(lv.status); bw = 2; }
          else if (hol) { border = colors.accent; bw = 2; }
          if (isSel && !isToday) { border = colors.primary; bw = 2; }
          if (isToday) { bg = colors.accent; fg = "#1B1B1B"; border = "transparent"; bw = 0; }
          return (
            <View key={iso} style={{ width: `${100 / 7}%`, padding: 3 }}>
              <Pressable onPress={() => setSelected(iso)} disabled={!inMonth} style={{ aspectRatio: 1, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: bg, borderWidth: bw, borderColor: border }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: fg }}>{d.getDate()}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={{ paddingTop: 8, gap: 8 }}>
        <Txt size={12} muted style={{ textAlign: "center" }}>{fmtDate(selected)}</Txt>
        {dayHoliday ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: 12 }}>
            <Ionicons name="flag-outline" size={16} color={colors.primary} />
            <Txt bold size={13}>{dayHoliday.name}</Txt>
          </View>
        ) : null}
        {dayLeaves.map((l, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: statusColor(l.status) }} />
            <View style={{ flex: 1 }}>
              <Txt bold size={13}>{l.leaveType ?? "Leave"}</Txt>
              <Txt size={11} muted>{fmtDate(l.startDate)}{l.endDate && l.endDate !== l.startDate ? ` – ${fmtDate(l.endDate)}` : ""}</Txt>
            </View>
            <Txt size={11} muted>{l.status}</Txt>
          </View>
        ))}
        {!dayHoliday && dayLeaves.length === 0 ? <Txt muted style={{ textAlign: "center" }}>No leave application on this Day</Txt> : null}
      </View>
    </View>
  );
}
