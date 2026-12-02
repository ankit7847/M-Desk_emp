import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { inr } from "@/lib/format";
import { Button, ErrorBox, IconBubble, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

const BLUE = "#3E6FD1";
const p2 = (n: number) => String(n).padStart(2, "0");
const dmy = (d: Date) => `${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}`;
// Categories shown when the backend doesn't send an eligibility breakdown.
const DEFAULT_CATS = ["FOOD EXPENSES", "FUEL EXPENSES", "OFFICE EXPENSES", "OTHER EXPENSE", "TRAVEL EXPENSE"];

export const numOrNull = (v: any) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null; // non-numeric ("NO LIMIT", "unlimited") => no limit
};
export const limitText = (n: number | null) => (n == null ? "NO LIMIT" : n.toFixed(2));

export type ClaimGroup = { name: string; perVisit: number | null; yearlyEnt: number | null; yearlyTaken: number; monthlyEnt: number | null; monthlyTaken: number };

// Normalise the /api/hr/claims eligibility list; falls back to the default categories.
export function parseClaimGroups(data: any): ClaimGroup[] {
  const groups = listOf(data, "eligibility", "groups", "claimGroups", "entitlements");
  const src = groups.length ? groups : DEFAULT_CATS.map((name) => ({ name }));
  return src.map((g: any) => ({
    name: String(g.name ?? g.category ?? g.group ?? g.claimType ?? "EXPENSE CLAIM").toUpperCase(),
    perVisit: numOrNull(g.perVisitLimit ?? g.perVisit ?? g.visitLimit),
    yearlyEnt: numOrNull(g.yearlyEntitlement ?? g.yearlyLimit ?? g.annualLimit ?? g.yearly?.entitlement),
    yearlyTaken: Number(g.yearlyTaken ?? g.takenYearly ?? g.yearly?.taken ?? 0),
    monthlyEnt: numOrNull(g.monthlyEntitlement ?? g.monthlyLimit ?? g.monthly?.entitlement),
    monthlyTaken: Number(g.monthlyTaken ?? g.takenMonthly ?? g.monthly?.taken ?? 0),
  }));
}

export const CLAIM_PILL: Record<string, { bg: string; fg: string; label: string }> = {
  PENDING: { bg: colors.warnBg, fg: colors.warn, label: "With HR" },
  APPROVED: { bg: colors.okBg, fg: colors.ok, label: "Approved" },
  PAID: { bg: colors.okBg, fg: colors.ok, label: "Paid" },
  REJECTED: { bg: colors.dangerBg, fg: colors.danger, label: "Returned" },
  CANCELLED: { bg: "#EEF0EA", fg: colors.muted, label: "Cancelled" },
};

function Checkbox({ on }: { on: boolean }) {
  return (
    <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
      {on ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
    </View>
  );
}

function EligCell({ head, val, align }: { head: string; val: string; align: "left" | "center" | "right" }) {
  const items = align === "left" ? "flex-start" : align === "center" ? "center" : "flex-end";
  return (
    <View style={{ flex: 1, alignItems: items }}>
      <Txt size={13} muted>{head}</Txt>
      <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: BLUE, marginTop: 2 }}>{val}</Text>
    </View>
  );
}

// One Entitlement / Taken / Balance line inside an eligibility card.
export function EligRow({ label, entitlement, taken }: { label: string; entitlement: number | null; taken: number }) {
  const balance = entitlement == null ? null : entitlement - taken;
  return (
    <View style={{ flexDirection: "row", marginTop: 14 }}>
      <EligCell head={label} val={limitText(entitlement)} align="left" />
      <EligCell head="Taken" val={taken.toFixed(2)} align="center" />
      <EligCell head="Balance" val={limitText(balance)} align="right" />
    </View>
  );
}

// One eligibility card: title + "Per visit limit:" and the two entitlement rows.
export function EligCard({ g }: { g: ClaimGroup }) {
  return (
    <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Txt bold size={16}>{g.name}</Txt>
        <Txt size={12} muted>Per visit limit:{g.perVisit != null ? ` ${g.perVisit.toFixed(2)}` : ""}</Txt>
      </View>
      <EligRow label="Yearly Entitlement" entitlement={g.yearlyEnt} taken={g.yearlyTaken} />
      <EligRow label="Monthly Entitlement" entitlement={g.monthlyEnt} taken={g.monthlyTaken} />
    </View>
  );
}

// "Year : / Month :" period header for the current month.
export function ClaimPeriod() {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return (
    <View style={{ flexDirection: "row" }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: colors.text }}>Year :</Text>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: colors.text, marginTop: 4 }}>{now.getFullYear()}</Text>
      </View>
      <View style={{ flex: 1.3 }}>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: colors.text }}>Month :</Text>
        <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: colors.text, marginTop: 4 }}>{dmy(first)} - {dmy(last)}</Text>
      </View>
    </View>
  );
}

// H-01 my claims. Eligibility (combined entitlement for the period) and Recent Claims list.
// TODO(api): confirm keys (mine[], totals { claimedThisYear, paidThisYear, inProcess }, eligibility[]).
export default function Claims() {
  const router = useRouter();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const load = useCallback(() => api<any>("/api/hr/claims"), []);
  const { data, error, loading, reload } = useLoad(load);
  const [tab, setTab] = useState<"eligibility" | "recent">(tabParam === "recent" ? "recent" : "eligibility");

  const mine = listOf(data, "mine", "claims", "rows");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const idOf = (c: any, i: number) => String(c.id ?? i);
  const allSelected = mine.length > 0 && selected.size === mine.length;
  const toggleOne = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(mine.map(idOf)));

  const groups = parseClaimGroups(data);
  const combined: ClaimGroup = {
    name: "EXPENSE CLAIM",
    perVisit: null,
    yearlyEnt: groups.every((g) => g.yearlyEnt == null) ? null : groups.reduce((s, g) => s + (g.yearlyEnt ?? 0), 0),
    yearlyTaken: groups.reduce((s, g) => s + g.yearlyTaken, 0),
    monthlyEnt: groups.every((g) => g.monthlyEnt == null) ? null : groups.reduce((s, g) => s + (g.monthlyEnt ?? 0), 0),
    monthlyTaken: groups.reduce((s, g) => s + g.monthlyTaken, 0),
  };

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />

      {/* Eligibility / Recent Claims toggle */}
      <View style={{ flexDirection: "row", backgroundColor: "#EFEFE9", borderRadius: radius.md, padding: 4 }}>
        {(["eligibility", "recent"] as const).map((v) => {
          const on = tab === v;
          return (
            <Pressable key={v} onPress={() => setTab(v)} style={{ flex: 1, backgroundColor: on ? colors.primary : "transparent", borderRadius: radius.sm, paddingVertical: 9, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? "#fff" : colors.muted }}>{v === "eligibility" ? "Eligibility" : "Recent Claims"}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading && !data ? <Loading /> : null}

      {tab === "eligibility" ? (
        <>
          <ClaimPeriod />
          <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Txt bold size={16}>{combined.name}</Txt>
              <Txt size={12} muted>Per visit limit:</Txt>
            </View>
            <EligRow label="Yearly Entitlement" entitlement={combined.yearlyEnt} taken={combined.yearlyTaken} />
            <EligRow label="Monthly Entitlement" entitlement={combined.monthlyEnt} taken={combined.monthlyTaken} />
            <Pressable onPress={() => router.push("/(app)/claims/details" as any)} style={{ alignSelf: "flex-end", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 18, marginTop: 16 }}>
              <Text style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 15, color: "#fff" }}>Claim Details</Text>
              <Ionicons name="chevron-forward" size={16} color="#fff" />
            </Pressable>
          </View>
        </>
      ) : (
        <>
          {/* Select All + selected count */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Pressable onPress={toggleAll} disabled={mine.length === 0} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Txt bold size={15}>Select All</Txt>
              <Checkbox on={allSelected} />
            </Pressable>
            <View style={{ minWidth: 40, borderRadius: 999, backgroundColor: colors.text, paddingHorizontal: 12, paddingVertical: 4, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: "#fff" }}>{p2(selected.size)}</Text>
            </View>
          </View>

          {data && mine.length === 0 ? (
            <View style={{ paddingVertical: 48, alignItems: "center" }}>
              <Txt size={18} muted>No Details to Display</Txt>
            </View>
          ) : null}

          {mine.length ? (
            <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
              {mine.map((c: any, i: number) => {
                const pill = CLAIM_PILL[c.status] ?? CLAIM_PILL.PENDING;
                const id = idOf(c, i);
                return (
                  <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                    <Pressable onPress={() => toggleOne(id)} hitSlop={8}><Checkbox on={selected.has(id)} /></Pressable>
                    <Pressable onPress={() => router.push(`/(app)/claims/${c.id}` as any)} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <IconBubble icon="receipt-outline" tint={tints.green} size={36} />
                      <View style={{ flex: 1 }}>
                        <Txt bold size={12}>{c.reference} · {c.category}</Txt>
                        <Txt size={10} muted>{c.description ?? c.project ?? ""}</Txt>
                      </View>
                      <View style={{ alignItems: "flex-end", gap: 3 }}>
                        <Txt bold size={12}>{inr(c.amount)}</Txt>
                        <View style={{ backgroundColor: pill.bg, paddingHorizontal: 8, paddingVertical: 1, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: pill.fg }}>{pill.label}</Text></View>
                      </View>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : null}
          <Button title="New claim" icon="add" onPress={() => router.push("/(app)/claims/new" as any)} />
        </>
      )}
    </Screen>
  );
}
