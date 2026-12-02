import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { listOf } from "@/lib/data";
import { inr } from "@/lib/format";
import { ErrorBox, IconBubble, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

const p2 = (n: number) => String(n).padStart(2, "0");

function Checkbox({ on }: { on: boolean }) {
  return (
    <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
      {on ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
    </View>
  );
}

// Draft claims (status DRAFT) saved from the Apply wizard.
export default function ClaimDrafts() {
  const router = useRouter();
  const load = useCallback(() => api<any>("/api/hr/claims"), []);
  const { data, error, loading, reload } = useLoad(load);
  const drafts = listOf(data, "mine", "claims", "rows").filter((c: any) => /DRAFT/i.test(String(c.status ?? "")));

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const idOf = (c: any, i: number) => String(c.id ?? i);
  const allSelected = drafts.length > 0 && selected.size === drafts.length;
  const toggleOne = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(drafts.map(idOf)));

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />

      {/* Select All + selected count */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable onPress={toggleAll} disabled={drafts.length === 0} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Txt bold size={15}>Select All</Txt>
          <Checkbox on={allSelected} />
        </Pressable>
        <View style={{ minWidth: 40, borderRadius: 999, backgroundColor: colors.text, paddingHorizontal: 12, paddingVertical: 4, alignItems: "center" }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: "#fff" }}>{p2(selected.size)}</Text>
        </View>
      </View>

      {loading && !data ? <Loading /> : null}

      {data && drafts.length === 0 ? (
        <View style={{ paddingVertical: 56, paddingHorizontal: 12, alignItems: "center" }}>
          <Txt size={17} muted style={{ textAlign: "center", lineHeight: 26 }}>
            You don&apos;t have any claims to show. Please apply for claim and come back.
          </Txt>
        </View>
      ) : null}

      {drafts.length ? (
        <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
          {drafts.map((c: any, i: number) => {
            const id = idOf(c, i);
            return (
              <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Pressable onPress={() => toggleOne(id)} hitSlop={8}><Checkbox on={selected.has(id)} /></Pressable>
                <Pressable onPress={() => router.push(`/(app)/claims/${c.id}` as any)} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <IconBubble icon="document-text-outline" tint={tints.green} size={36} />
                  <View style={{ flex: 1 }}>
                    <Txt bold size={12}>{c.claimName ?? c.category ?? "Claim"}</Txt>
                    <Txt size={10} muted>{c.receiptDate ?? c.expenseDate ?? c.description ?? ""}</Txt>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 3 }}>
                    <Txt bold size={12}>{inr(c.claimableAmount ?? c.amount)}</Txt>
                    <View style={{ backgroundColor: "#EEF0EA", paddingHorizontal: 8, paddingVertical: 1, borderRadius: 999 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 9, color: colors.muted }}>Draft</Text></View>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}
