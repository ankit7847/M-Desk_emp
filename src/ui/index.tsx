import { ReactNode } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { colors, fonts, radius, space } from "./theme";

export function Txt({ children, size = 14, bold, muted, color, serif, style }: { children: ReactNode; size?: number; bold?: boolean; muted?: boolean; color?: string; serif?: boolean; style?: object }) {
  const family = serif ? fonts.serif : bold ? fonts.semibold : fonts.regular;
  return <Text style={[{ fontSize: size, color: color ?? (muted ? colors.muted : colors.text), fontFamily: family }, style]}>{children}</Text>;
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

export function Button({ title, onPress, loading, disabled, variant = "primary", icon }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: "primary" | "outline" | "danger"; icon?: keyof typeof Ionicons.glyphMap }) {
  const bg = variant === "primary" ? colors.primary : variant === "danger" ? colors.danger : "#fff";
  const fg = variant === "outline" ? colors.primary : "#fff";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.btn, { backgroundColor: bg, borderColor: variant === "outline" ? colors.border : bg, opacity: disabled || loading ? 0.55 : 1 }]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Ionicons name={icon} size={17} color={fg} /> : null}
          <Text style={{ color: fg, fontFamily: fonts.semibold, fontSize: 15 }}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, error, icon, ...props }: TextInputProps & { label: string; error?: string; icon?: keyof typeof Ionicons.glyphMap }) {
  const [hide, setHide] = useState(true);
  const secure = !!props.secureTextEntry;
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 5 }}>
      {label ? <Txt size={12} bold>{label}</Txt> : null}
      <View style={[styles.inputWrap, focus ? { borderColor: colors.primary } : null, error ? { borderColor: colors.danger } : null, props.multiline ? { minHeight: 84, alignItems: "flex-start", paddingTop: 10 } : null]}>
        {icon ? <Ionicons name={icon} size={17} color={colors.muted} /> : null}
        <TextInput
          placeholderTextColor={colors.muted}
          {...props}
          secureTextEntry={secure && hide}
          onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
          style={[{ flex: 1, fontSize: 15, color: colors.text, fontFamily: fonts.regular, padding: 0 }, props.multiline ? { textAlignVertical: "top" } : null]}
        />
        {secure ? <Ionicons name={hide ? "eye-off-outline" : "eye-outline"} size={18} color={colors.muted} onPress={() => setHide(!hide)} /> : null}
      </View>
      {error ? <Txt size={12} color={colors.danger}>{error}</Txt> : null}
    </View>
  );
}

/** Small gold rule + caps label above a heading, e.g. "— M-DESK · EMPLOYEE". */
export function Eyebrow({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: 16, height: 2, backgroundColor: colors.accent }} />
      <Text style={{ color: colors.primary, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2 }}>{text.toUpperCase()}</Text>
    </View>
  );
}

export function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" }}>
      <Image source={require("../../assets/logo.png")} style={{ width: 26, height: 26 }} resizeMode="contain" />
      <View>
        <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.primary, letterSpacing: 0.4 }}>M-DESK</Text>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 6, color: colors.muted, letterSpacing: 1.4, marginTop: -2 }}>CUSTOM PLATFORM</Text>
      </View>
    </View>
  );
}

/** Two or three way switch: grey track, white active pill. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: "row", backgroundColor: "#ECEEE8", borderRadius: radius.md, padding: 3 }}>
      {options.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={{ flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: "center", backgroundColor: value === v ? "#fff" : "transparent" }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: value === v ? colors.primary : colors.muted }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Round tinted icon bubble. */
export function IconBubble({ icon, tint, size = 40 }: { icon: keyof typeof Ionicons.glyphMap; tint: readonly [string, string]; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: tint[0], alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={icon} size={size * 0.5} color={tint[1]} />
    </View>
  );
}

export function Chip({ label, tone = "muted", onPress, active }: { label: string; tone?: "ok" | "warn" | "danger" | "muted"; onPress?: () => void; active?: boolean }) {
  const map = { ok: [colors.okBg, colors.ok], warn: [colors.warnBg, colors.warn], danger: [colors.dangerBg, colors.danger], muted: [colors.border, colors.muted] } as const;
  const [bg, fg] = active ? [colors.primary, "#fff"] : map[tone];
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
      <Text style={{ color: fg, fontSize: 12, fontFamily: fonts.semibold }}>{label}</Text>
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
  btn: { height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center", borderWidth: 1.5 },
  inputWrap: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: "#fff" },
});
