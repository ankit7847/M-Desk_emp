import { useCallback } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { useLoad } from "@/lib/useLoad";
import { Button, Card, ErrorBox, Eyebrow, Loading, Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const initials = (n?: string) => (n ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

// J-06 policy and committee. TODO(api): confirm keys (committee members: name, role).
export default function Posh() {
  const router = useRouter();
  const load = useCallback(() => api<any>("/api/hr/posh"), []);
  const { data, error } = useLoad(load);
  const members: any[] = data?.icMembers ?? data?.committee ?? data?.members ?? [];
  return (
    <Screen>
      <ErrorBox message={error} />
      <View style={{ backgroundColor: colors.okBg, borderRadius: radius.md, borderWidth: 1, borderColor: "#CBE8D8", padding: 12 }}>
        <Txt bold>Safe workplace</Txt>
        <Txt size={11} muted>Complaints go only to the Internal Committee.</Txt>
      </View>
      <Eyebrow text="Internal committee" />
      {!data && !error ? <Loading /> : null}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        {members.map((m, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: i === 0 ? colors.avatar : colors.primary, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 11 }}>{initials(m.name)}</Text>
            </View>
            <View><Txt bold size={13}>{m.name}</Txt><Txt size={10} muted>{[m.email, m.phone].filter(Boolean).join(" · ")}</Txt></View>
          </View>
        ))}
      </View>
      <Button title="File a confidential complaint" icon="shield-checkmark-outline" onPress={() => router.push("/(app)/policies/complaint" as any)} />
    </Screen>
  );
}
