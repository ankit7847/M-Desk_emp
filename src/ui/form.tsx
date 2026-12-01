import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, type TextInputProps, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, radius } from "./theme";

// Profile edit forms: tinted boxes (dropdowns also get a light outline), label with a red * when required,
// dropdowns and dates open a bottom sheet.

const box = { backgroundColor: colors.primaryLight, borderRadius: radius.md, minHeight: 56, paddingHorizontal: 14 } as const;
const outlined = { ...box, borderWidth: 1.5, borderColor: "#CFE3D7" } as const;

export function FormLabel({ label, required, small }: { label: string; required?: boolean; small?: boolean }) {
  return (
    <Text style={{ fontFamily: fonts.regular, fontSize: small ? 14 : 17, color: small ? "#3A3F45" : colors.text, marginBottom: small ? 12 : 10 }}>
      {label}
      {required ? <Text style={{ color: colors.danger, fontSize: 13 }}>*</Text> : null}
    </Text>
  );
}

export function FormInput({ label, required, smallLabel, ...props }: TextInputProps & { label: string; required?: boolean; smallLabel?: boolean }) {
  return (
    <View>
      <FormLabel label={label} required={required} small={smallLabel} />
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[box, { fontFamily: fonts.medium, fontSize: 16, color: colors.text, paddingVertical: 14, outlineStyle: "none" } as any, props.multiline ? { minHeight: 120, textAlignVertical: "top" } : null]}
      />
    </View>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");

/** One scrollable column of the date sheet. */
function DateColumn({ items, value, onPick }: { items: { v: number; label: string }[]; value: number; onPick: (v: number) => void }) {
  return (
    <ScrollView style={{ flex: 1, maxHeight: 260 }}>
      {items.map((it) => {
        const on = it.v === value;
        return (
          <Pressable key={it.v} onPress={() => onPick(it.v)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ paddingVertical: 10, alignItems: "center", borderRadius: radius.sm, backgroundColor: on ? colors.primaryLight : "transparent" }}>
            <Text style={{ fontFamily: on ? fonts.semibold : fonts.regular, fontSize: 16, color: on ? colors.primary : colors.text }}>{it.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/**
 * Date field with a calendar icon. Stores YYYY-MM-DD, shows DD-MM-YYYY, picks from Day / Month / Year lists.
 * Plain React Native (no native date-picker module), so it works in Expo Go and the web preview.
 */
export function FormDate({ label, required, value, onChange, maxYear = new Date().getFullYear(), minYear = 1940 }: { label: string; required?: boolean; value: string; onChange: (v: string) => void; maxYear?: number; minYear?: number }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const today = new Date();
  const [y, setY] = useState(m ? +m[1] : today.getFullYear());
  const [mo, setMo] = useState(m ? +m[2] : today.getMonth() + 1);
  const [d, setD] = useState(m ? +m[3] : today.getDate());
  const daysInMonth = new Date(y, mo, 0).getDate();
  const day = Math.min(d, daysInMonth);
  const shown = m ? `${m[3]}-${m[2]}-${m[1]}` : "";

  return (
    <View>
      <FormLabel label={label} required={required} />
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${shown || "not set"}`} style={[box, { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }]}>
        <Text style={{ fontFamily: fonts.medium, fontSize: 16, color: shown ? colors.text : colors.muted }}>{shown || label}</Text>
        <Ionicons name="calendar" size={26} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" }}>
          <Pressable style={{ backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: Math.max(insets.bottom, 16), gap: 12 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.text }}>{label}</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <DateColumn items={Array.from({ length: daysInMonth }, (_, i) => ({ v: i + 1, label: pad(i + 1) }))} value={day} onPick={setD} />
              <DateColumn items={MONTHS.map((l, i) => ({ v: i + 1, label: l }))} value={mo} onPick={setMo} />
              <DateColumn items={Array.from({ length: maxYear - minYear + 1 }, (_, i) => ({ v: maxYear - i, label: String(maxYear - i) }))} value={y} onPick={setY} />
            </View>
            <SubmitButton title="Done" onPress={() => { onChange(`${y}-${pad(mo)}-${pad(day)}`); setOpen(false); }} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/** Dropdown: shows the value (or the placeholder, default "--Select <label>--") with a chevron; tapping opens a list in a bottom sheet. */
export function FormSelect({ label, required, value, options, onChange, placeholder }: { label: string; required?: boolean; value: string; options: readonly string[]; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  // Keep an existing value selectable even if it isn't one of the listed options.
  const list = value && !options.some((o) => o.toLowerCase() === value.toLowerCase()) ? [value, ...options] : options;
  return (
    <View>
      <FormLabel label={label} required={required} />
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${value || "not selected"}`} style={[outlined, { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }]}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: value ? colors.text : "#3A3F45" }}>{value || placeholder || `--Select ${label}--`}</Text>
        <Ionicons name="chevron-down" size={26} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" }}>
          <Pressable style={{ backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 16, paddingBottom: Math.max(insets.bottom, 16), maxHeight: "70%" }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.text, paddingHorizontal: 20, marginBottom: 8 }}>Select {label}</Text>
            <ScrollView>
              {list.map((o) => {
                const selected = o.toLowerCase() === value.toLowerCase();
                return (
                  <Pressable key={o} onPress={() => { onChange(o); setOpen(false); }} accessibilityRole="button" accessibilityState={{ selected }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border }}>
                    <Text style={{ fontFamily: selected ? fonts.semibold : fonts.regular, fontSize: 16, color: selected ? colors.primary : colors.text }}>{o}</Text>
                    {selected ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/** Label with a square checkbox beside it. */
export function FormCheckbox({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="checkbox" accessibilityState={{ checked: value }} style={{ flexDirection: "row", alignItems: "center", gap: 18, paddingVertical: 4 }}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 17, color: colors.text }}>{label}</Text>
      <View style={{ width: 30, height: 30, borderRadius: 8, borderWidth: 1.5, borderColor: value ? colors.primary : colors.muted, backgroundColor: value ? colors.primary : "#fff", alignItems: "center", justifyContent: "center" }}>
        {value ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}
      </View>
    </Pressable>
  );
}

export function SubmitButton({ title = "Submit", onPress, loading, disabled }: { title?: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={{ backgroundColor: colors.submit, opacity: disabled ? 0.5 : 1, borderRadius: radius.md, height: 58, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}
    >
      {loading ? <ActivityIndicator color="#fff" /> : <Text style={{ fontFamily: fonts.medium, fontSize: 18, color: "#fff" }}>{title}</Text>}
    </Pressable>
  );
}
