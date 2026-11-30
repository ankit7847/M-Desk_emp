import type { ReactNode } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, radius } from "./theme";

type IconName = keyof typeof Ionicons.glyphMap;

/** Profile page frame: green band (optional icon row + section title) over a rounded white sheet that scrolls. */
export function ProfileShell({ title, top, children, onRefresh, refreshing }: { title: string; top?: ReactNode; children: ReactNode; onRefresh?: () => void; refreshing?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.primary }}>
      <View style={{ paddingTop: 6, paddingBottom: 22, gap: 20 }}>
        {top}
        <Text style={{ fontFamily: fonts.medium, fontSize: 19, letterSpacing: 1, color: "#fff", paddingHorizontal: 20 }}>{title.toUpperCase()}</Text>
      </View>
      <View style={{ flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: "hidden" }}>
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 32, gap: 12 }}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

/** Row of round section buttons; the selected one is filled white. */
export function SectionIcons<K extends string>({ items, value, onChange }: { items: readonly { key: K; icon: IconName; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}>
      {items.map((it) => {
        const active = it.key === value;
        return (
          <Pressable
            key={it.key}
            onPress={() => onChange(it.key)}
            accessibilityRole="tab"
            accessibilityLabel={it.label}
            accessibilityState={{ selected: active }}
            style={{ width: 62, height: 62, borderRadius: 31, borderWidth: 2, borderColor: "#fff", alignItems: "center", justifyContent: "center", backgroundColor: active ? "#fff" : "transparent" }}
          >
            <Ionicons name={it.icon} size={26} color={active ? colors.primary : "#fff"} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Card heading with an optional "Edit" link on the right. */
export function SheetHeading({ title, onEdit }: { title: string; onEdit?: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 20, color: colors.text }}>{title}</Text>
      {onEdit ? (
        <Pressable onPress={onEdit} hitSlop={10} accessibilityRole="button">
          <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.primary }}>Edit</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Read-only label + tinted value box. */
export function InfoField({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={{ gap: 8, marginTop: 6 }}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.text }}>{label}</Text>
      <View style={{ backgroundColor: colors.primaryLight, borderRadius: radius.md, minHeight: 52, paddingHorizontal: 16, paddingVertical: 14, justifyContent: "center" }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: colors.text }}>{value || ""}</Text>
      </View>
    </View>
  );
}

/** Square "+" tile under Attached Documents. */
export function AddTile({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: 110, height: 130, borderRadius: radius.lg, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name="add-circle-outline" size={52} color={colors.muted} />
    </Pressable>
  );
}

const TAB_ICONS: Record<string, IconName> = { index: "grid-outline", assets: "laptop-outline", documents: "document-text-outline" };

/** Footer for the Profile tabs: bar on top of the active tab, green icon + label. Props come from expo-router <Tabs tabBar>. */
export function ProfileTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: "row", backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 8) }}>
      {state.routes.map((r, i) => {
        const active = i === state.index;
        const color = active ? colors.primary : colors.text;
        return (
          <Pressable key={r.key} onPress={() => { if (!active) navigateToTab(r.key); }} accessibilityRole="tab" accessibilityState={{ selected: active }} style={{ flex: 1, alignItems: "center", gap: 4 }}>
            <View style={{ alignSelf: "stretch", height: 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: active ? colors.primary : "transparent", marginBottom: 6 }} />
            <Ionicons name={TAB_ICONS[r.name] ?? "ellipse-outline"} size={28} color={color} />
            <Text style={{ fontFamily: active ? fonts.bold : fonts.regular, fontSize: 13, color }}>{descriptors[r.key]?.options.title ?? r.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
