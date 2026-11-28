import { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, RefreshControl } from "react-native";
import { colors, radius, space } from "./theme";

export function Txt({ children, size = 14, bold, muted, color, style }: { children: ReactNode; size?: number; bold?: boolean; muted?: boolean; color?: string; style?: object }) {
  return <Text style={[{ fontSize: size, color: color ?? (muted ? colors.muted : colors.text), fontWeight: bold ? "700" : "400" }, style]}>{children}</Text>;
}

/** Page wrapper: scrolls, pull to refresh, padding. */
export function Screen({ children, onRefresh, refreshing, padded = true }: { children: ReactNode; onRefresh?: () => void; refreshing?: boolean; padded?: boolean }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={padded ? { padding: space.lg, gap: space.md } : undefined}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({ title, onPress, loading, disabled, variant = "primary" }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: "primary" | "outline" | "danger" }) {
  const bg = variant === "primary" ? colors.primary : variant === "danger" ? colors.danger : "transparent";
  const fg = variant === "outline" ? colors.primary : "#fff";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.btn, { backgroundColor: bg, borderColor: variant === "outline" ? colors.primary : bg, opacity: disabled || loading ? 0.6 : 1 }]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontWeight: "700", fontSize: 15 }}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Txt size={12} muted bold>{label}</Txt>
      <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, error ? { borderColor: colors.danger } : null, props.multiline ? { minHeight: 80, textAlignVertical: "top" } : null]} />
      {error ? <Txt size={12} color={colors.danger}>{error}</Txt> : null}
    </View>
  );
}

export function Chip({ label, tone = "muted", onPress, active }: { label: string; tone?: "ok" | "warn" | "danger" | "muted"; onPress?: () => void; active?: boolean }) {
  const map = { ok: [colors.okBg, colors.ok], warn: [colors.warnBg, colors.warn], danger: [colors.dangerBg, colors.danger], muted: [colors.border, colors.muted] } as const;
  const [bg, fg] = active ? [colors.primary, "#fff"] : map[tone];
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

export function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={{ backgroundColor: colors.dangerBg, padding: space.md, borderRadius: radius.md }}>
      <Txt color={colors.danger}>{message}</Txt>
    </View>
  );
}

export function Loading() {
  return <View style={{ padding: space.xl, alignItems: "center" }}><ActivityIndicator color={colors.primary} /></View>;
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm }, style]}>{children}</View>;
}

export function Empty({ text }: { text: string }) {
  return <View style={{ padding: space.xl, alignItems: "center" }}><Txt muted>{text}</Txt></View>;
}

/** Placeholder for modules that are designed but not built yet. */
export function ModuleStub({ title, screens, endpoints }: { title: string; screens: string; endpoints: string[] }) {
  return (
    <Screen>
      <Card>
        <Txt bold size={18}>{title}</Txt>
        <Txt muted>Not built yet. Design screens: {screens}</Txt>
        <Txt size={12} muted style={{ marginTop: 8 }}>Endpoints to wire:</Txt>
        {endpoints.map((e) => <Txt key={e} size={12}>• {e}</Txt>)}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: colors.border, gap: space.sm },
  btn: { height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  input: { height: 46, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: "#fff", color: colors.text, fontSize: 15 },
});
