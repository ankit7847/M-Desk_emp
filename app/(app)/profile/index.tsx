import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import { useMe } from "@/auth/session";
import { useLoad } from "@/lib/useLoad";
import { ErrorBox, IconBubble, Screen, Txt } from "@/ui";
import { colors, fonts, radius, tints } from "@/ui/theme";

const initials = (n?: string) => (n ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

// M-01 my profile. GET /api/profile is the full self view (bank and ID numbers come masked).
// TODO(api): confirm key names in the response (employee, profileChangeRequests, assets).
export default function Profile() {
  const me = useMe();
  const router = useRouter();
  const emp = me.employee!;
  const load = useCallback(() => api<any>("/api/profile"), []);
  const { data, error, reload, loading } = useLoad(load);
  const pending: any[] = (data?.profileChangeRequests ?? []).filter((c: any) => c.status === "PENDING");
  const assets: any[] = data?.assets ?? [];
  const e = data?.employee ?? data ?? {};

  const items: { icon: keyof typeof Ionicons.glyphMap; tint: readonly [string, string]; title: string; sub: string; go?: string }[] = [
    { icon: "person-outline", tint: tints.green, title: "Personal details", sub: "DOB, gender, blood group" },
    { icon: "phone-portrait-outline", tint: tints.blue, title: "Contact & address", sub: e.phone ?? e.mobile ?? "Phone, email, address", go: "edit" },
    { icon: "business-outline", tint: tints.amber, title: "Bank & statutory", sub: "Bank, PAN (masked)" },
    { icon: "people-outline", tint: tints.green, title: "Family & emergency contact", sub: "Emergency contacts" },
    { icon: "desktop-outline", tint: tints.purple, title: "Assets assigned", sub: assets.length ? `${assets.length} item${assets.length > 1 ? "s" : ""}` : "Laptop, tablet, SIM" },
  ];

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <View style={{ alignItems: "center", gap: 4, marginTop: 4 }}>
        <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: colors.avatar, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 24 }}>{initials(emp.name)}</Text>
        </View>
        <Txt bold size={17}>{emp.name}</Txt>
        <Txt size={11} muted>{[emp.position?.title, emp.code].filter(Boolean).join(" · ")}</Txt>
      </View>
      <ErrorBox message={error} />
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        {items.map((it, i) => (
          <Pressable key={it.title} onPress={() => it.go && router.push(`/(app)/profile/${it.go}` as any)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <IconBubble icon={it.icon} tint={it.tint} size={36} />
            <View style={{ flex: 1 }}><Txt bold size={13}>{it.title}</Txt><Txt size={10} muted>{it.sub}</Txt></View>
            <Ionicons name="chevron-forward" size={15} color={colors.muted} />
          </Pressable>
        ))}
      </View>
      {pending.length ? (
        <Pressable onPress={() => router.push("/(app)/profile/changes" as any)} style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.okBg, borderRadius: radius.md, padding: 12 }}>
          <Ionicons name="hourglass-outline" size={16} color={colors.ok} />
          <Txt size={11} bold style={{ flex: 1 }}>{pending[0].section ? `${String(pending[0].section).replace(/^./, (c: string) => c.toUpperCase())} change waiting for HR` : "A change is waiting for HR"}</Txt>
        </Pressable>
      ) : null}
      <Pressable onPress={() => router.push("/(app)/profile/changes" as any)} style={{ alignItems: "center", paddingVertical: 4 }}><Txt size={12} bold color={colors.primary}>My change requests</Txt></Pressable>
      <Pressable onPress={() => router.push("/(app)/profile/settings" as any)} style={{ alignItems: "center", paddingVertical: 4 }}><Txt size={12} bold color={colors.primary}>Settings</Txt></Pressable>
    </Screen>
  );
}
