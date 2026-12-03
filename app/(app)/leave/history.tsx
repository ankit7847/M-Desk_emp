import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api, ApiError } from "@/api/client";
import type { Holiday, LeaveRequest } from "@/api/types";
import { useMe } from "@/auth/session";
import { useLoad } from "@/lib/useLoad";
import { fmtDate, todayIST } from "@/lib/format";
import { Empty, ErrorBox, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const BLUE = "#3E6FD1";
const GOLD = "#0F4D34";
const TRACK = "#E7EAE3";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const p2 = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const dmy = (iso: string) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}`;
const yearOf = (iso?: string) => Number(String(iso ?? "").slice(0, 4)) || 0;
const statusColor = (s?: string) => {
  const u = (s || "").toUpperCase();
  if (/APPROV/.test(u)) return colors.ok;
  if (/REJECT|CANCEL|DECLIN/.test(u)) return colors.danger;
  return GOLD; // pending / other
};

// The leave types shown, in order, each matched against the API's own labels.
const TYPES = [
  { re: /earn|eared|annual|privilege|^pl$|^el$/i, label: "Earned Leave" },
  { re: /sick|medical|^sl$/i, label: "Sick Leave" },
  { re: /casual|causal|^cl$/i, label: "Casual Leave" },
];

const labelOf = (r: any) => String(r?.label ?? r?.leaveType ?? r?.type ?? "");

function Num({ label, value, align }: { label: string; value: number; align: "left" | "center" | "right" }) {
  const items = align === "left" ? "flex-start" : align === "center" ? "center" : "flex-end";
  return (
    <View style={{ flex: 1, alignItems: items }}>
      <Txt size={12} muted>{label}</Txt>
      <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: BLUE }}>{value.toFixed(1)}</Text>
    </View>
  );
}

function StatusBadge({ status }: { status: string }) {
  const c = statusColor(status);
  return (
    <View style={{ backgroundColor: c, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: "#fff" }}>{(status || "").toUpperCase()}</Text>
    </View>
  );
}

function RequestRow({ r, onCancel }: { r: LeaveRequest; onCancel?: (id: string) => void }) {
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 12, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt bold size={14}>{r.leaveType} {r.halfDay ? "Half Day" : "Full Day"}</Txt>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: BLUE }}>
            {dmy(String(r.startDate).slice(0, 10))}{r.endDate && r.endDate !== r.startDate ? ` - ${dmy(String(r.endDate).slice(0, 10))}` : " -"}
          </Text>
        </View>
        <View style={{ alignItems: "center", paddingHorizontal: 10 }}>
          <Txt size={12} muted>Days</Txt>
          <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.text }}>{Number(r.days ?? 0).toFixed(1)}</Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <Txt size={12} muted>Status:</Txt>
          <StatusBadge status={r.status} />
        </View>
      </View>
      {onCancel && /PENDING/i.test(r.status) ? (
        <Pressable onPress={() => onCancel(r.id)} style={{ alignSelf: "flex-start", borderWidth: 1, borderColor: colors.danger, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 5 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.danger }}>Cancel</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// L-03 my requests, L-04 cancel. Grouped per leave type with balances, a year filter and a calendar view.
export default function LeaveHistory() {
  const me = useMe();
  const load = useCallback(() => api<LeaveRequest[] | { requests: LeaveRequest[] }>("/api/hr/leave").then((r) => (Array.isArray(r) ? r : r.requests ?? [])), []);
  const { data, error, loading, reload } = useLoad(load);
  const [err, setErr] = useState<string | null>(null);

  const [view, setView] = useState<"list" | "calendar">("list");
  const [sortBy, setSortBy] = useState<"group" | "date">("group");
  const [yearOpen, setYearOpen] = useState(false);
  const [year, setYear] = useState(() => Number(todayIST().slice(0, 4)));
  const [open, setOpen] = useState<string | null>(null);

  const requests = data ?? [];
  const allRows = me.leaveBalance?.rows ?? [];
  const holidays = (me.holidays ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));

  const years = Array.from(new Set([year, Number(todayIST().slice(0, 4)), ...requests.map((r) => yearOf(r.startDate))].filter(Boolean))).sort((a, b) => b - a);
  const inYear = requests.filter((r) => yearOf(r.startDate) === year);

  const rows = TYPES.map((t) => {
    const found = allRows.find((r) => t.re.test(labelOf(r)));
    return {
      re: t.re,
      label: found ? labelOf(found) : t.label,
      eligible: found?.allowance ?? 0,
      taken: found?.used ?? 0,
      balance: found?.remaining ?? 0,
    };
  });

  async function cancel(id: string) {
    try { await api(`/api/hr/leave/${id}`, { json: { action: "CANCEL" } }); setErr(null); reload(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not cancel."); }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error ?? err} />

      {/* List / Calendar toggle */}
      <View style={{ flexDirection: "row", backgroundColor: "#EFEFE9", borderRadius: radius.md, padding: 4 }}>
        {(["list", "calendar"] as const).map((v) => {
          const on = view === v;
          return (
            <Pressable key={v} onPress={() => setView(v)} style={{ flex: 1, backgroundColor: on ? colors.primary : "transparent", borderRadius: radius.sm, paddingVertical: 9, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? "#fff" : colors.muted }}>{v === "list" ? "List View" : "Calendar View"}</Text>
            </Pressable>
          );
        })}
      </View>

      {view === "list" ? (
        <>
          {/* year dropdown + sort control */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Pressable onPress={() => setYearOpen((o) => !o)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 12, paddingHorizontal: 14 }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.text }}>{year}</Text>
                <Ionicons name={yearOpen ? "chevron-up" : "chevron-down"} size={18} color={colors.muted} />
              </Pressable>
              {yearOpen ? (
                <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginTop: 6, overflow: "hidden" }}>
                  {years.map((y) => (
                    <Pressable key={y} onPress={() => { setYear(y); setYearOpen(false); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 11, paddingHorizontal: 14 }}>
                      <Text style={{ fontFamily: y === year ? fonts.bold : fonts.regular, fontSize: 14, color: colors.text }}>{y}</Text>
                      {y === year ? <Ionicons name="checkmark" size={16} color={colors.primary} /> : null}
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
            <Pressable onPress={() => setSortBy((s) => (s === "group" ? "date" : "group"))} style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 12, paddingHorizontal: 12 }}>
              <Txt size={12} muted>Sort By</Txt>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: BLUE }}>{sortBy === "group" ? "Group" : "Date"}</Text>
              <Ionicons name="swap-horizontal" size={16} color={BLUE} />
            </Pressable>
          </View>

          {sortBy === "group" ? (
            rows.map((r) => {
              const isOpen = open === r.label;
              const pct = r.eligible > 0 ? Math.min(1, r.taken / r.eligible) : 0;
              const mine = inYear.filter((q) => r.re.test(q.leaveType)).sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)));
              return (
                <View key={r.label} style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16 }}>
                  <Pressable onPress={() => setOpen(isOpen ? null : r.label)} style={{ gap: 12 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                      <Txt bold size={18}>{r.label}</Txt>
                      <Ionicons name={isOpen ? "chevron-up" : "chevron-down"} size={20} color={colors.text} />
                    </View>
                    <View style={{ flexDirection: "row" }}>
                      <Num label="Eligible" value={r.eligible} align="left" />
                      <Num label="Taken" value={r.taken} align="center" />
                      <Num label="Balance" value={r.balance} align="right" />
                    </View>
                    <View style={{ height: 9, borderRadius: 999, backgroundColor: TRACK, overflow: "hidden" }}>
                      <View style={{ width: `${pct * 100}%`, height: 9, borderRadius: 999, backgroundColor: GOLD }} />
                    </View>
                  </Pressable>
                  {isOpen ? (
                    mine.length ? mine.map((q) => <RequestRow key={q.id} r={q} onCancel={cancel} />)
                      : <Txt size={13} muted style={{ paddingTop: 12 }}>No applications in {year}.</Txt>
                  ) : null}
                </View>
              );
            })
          ) : (
            <>
              {inYear.length === 0 ? <Empty text={`No leave requests in ${year}`} /> : null}
              {inYear.slice().sort((a, b) => String(b.startDate).localeCompare(String(a.startDate))).map((q) => (
                <View key={q.id} style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingBottom: 4, paddingTop: 2 }}>
                  <RequestRow r={q} onCancel={cancel} />
                </View>
              ))}
            </>
          )}
        </>
      ) : (
        <HistoryCalendar requests={requests} holidays={holidays} />
      )}
    </Screen>
  );
}

// Month grid: days covered by a leave request get a status-colored border, holidays a gold border,
// today is filled; tapping a day lists its applications.
function HistoryCalendar({ requests, holidays }: { requests: LeaveRequest[]; holidays: Holiday[] }) {
  const todayISO = todayIST();
  const [cursor, setCursor] = useState(() => ({ y: Number(todayISO.slice(0, 4)), m: Number(todayISO.slice(5, 7)) - 1 }));
  const [selected, setSelected] = useState(todayISO);

  const leavesOn = (iso: string) => requests.filter((l) => {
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
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 24, color: BLUE }}>{MONTHS[cursor.m]} {cursor.y}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Pressable onPress={prev} hitSlop={10}><Ionicons name="chevron-back" size={20} color={colors.text} /></Pressable>
          <Pressable onPress={next} hitSlop={10}><Ionicons name="chevron-forward" size={20} color={colors.text} /></Pressable>
          <Pressable onPress={() => { setCursor({ y: Number(todayISO.slice(0, 4)), m: Number(todayISO.slice(5, 7)) - 1 }); setSelected(todayISO); }} hitSlop={10}>
            <Ionicons name="calendar-outline" size={22} color={colors.text} />
          </Pressable>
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

      {/* legend */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16, paddingTop: 2 }}>
        {([["Approved", colors.ok], ["Pending", GOLD], ["Rejected/Cancelled Leaves", colors.danger]] as const).map(([lbl, c]) => (
          <View key={lbl} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 16, height: 16, borderRadius: 4, borderWidth: 2, borderColor: c, backgroundColor: colors.card }} />
            <Txt size={12}>{lbl}</Txt>
          </View>
        ))}
      </View>

      <View style={{ paddingTop: 8, gap: 8 }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: BLUE }}>On {dmy(selected)}</Text>
        {dayHoliday ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: 12 }}>
            <Ionicons name="flag-outline" size={16} color={colors.primary} />
            <Txt bold size={13}>{dayHoliday.name}</Txt>
          </View>
        ) : null}
        {dayLeaves.map((l) => (
          <View key={l.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: statusColor(l.status) }} />
            <View style={{ flex: 1 }}>
              <Txt bold size={13}>{l.leaveType}{l.halfDay ? " · Half Day" : ""}</Txt>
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
