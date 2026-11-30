import { View } from "react-native";
import { useProfile } from "@/lib/profile";
import { cap } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Chip, Empty, ErrorBox, IconBubble, Loading, Txt } from "@/ui";
import { ProfileShell, SheetHeading } from "@/ui/profile";
import { colors, tints } from "@/ui/theme";

// Assets assigned to me (laptop, phone, SIM ...), from GET /api/profile.
export default function ProfileAssets() {
  const { assets, error, loading, reload } = useProfile();
  return (
    <ProfileShell title="Assets" onRefresh={reload} refreshing={loading}>
      <SheetHeading title="Assigned to me" />
      <ErrorBox message={error} />
      {loading && !assets.length ? <Loading /> : null}
      {!loading && !assets.length ? <Empty text="No assets assigned to you" /> : null}
      {assets.map((a, i) => (
        <View key={a.id ?? i} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
          <IconBubble icon="laptop-outline" tint={tints.green} size={40} />
          <View style={{ flex: 1 }}>
            <Txt bold size={14}>{[a.make, a.model].filter(Boolean).join(" ") || cap(a.kind) || "Asset"}</Txt>
            <Txt size={11} muted>{[cap(a.kind), a.tag, a.serial ? `S/N ${a.serial}` : null, a.warrantyUntil ? `warranty till ${fmtDate(a.warrantyUntil)}` : null].filter(Boolean).join(" · ")}</Txt>
          </View>
          {a.status ? <Chip label={cap(a.status)} tone="ok" /> : null}
        </View>
      ))}
    </ProfileShell>
  );
}
