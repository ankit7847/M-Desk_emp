// ONE place for look and feel. Matches "M-DESK Employee Dashboard — mobile screens v1.0".
export const colors = {
  primary: "#0F4D34", // header / buttons
  primaryDark: "#0A3A28",
  primaryLight: "#E3F1E9",
  accent: "#0F4D34", // primary green accent (was gold)
  bg: "#FAF8F2", // cream page
  card: "#FFFFFF",
  text: "#14231C",
  muted: "#6B7A72",
  border: "#E4E7E0",
  danger: "#B42318",
  dangerBg: "#FDECEA",
  warn: "#B54708",
  warnBg: "#FEF3E2",
  ok: "#1E7B4F",
  okBg: "#E6F4EC",
  avatar: "#E07B12",
  /** Company Policies screen: grey of its tab track and search box. */
  policyMuted: "#E4E8EF",
  /** Submit button on the profile edit forms: same green as the headers. */
  submit: "#0F4D34",
};
/** Tinted icon bubbles used on Home tiles and list rows: [background, icon colour]. */
export const tints = {
  green: ["#E3F4EA", "#1E7B4F"],
  blue: ["#E6EEFB", "#2F5FD0"],
  purple: ["#EFE7FB", "#7B3FD0"],
  amber: ["#FDF1D8", "#B7791F"],
  red: ["#FDE8E6", "#D64545"],
} as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 12, lg: 16 };
/** Font families loaded in app/_layout.tsx. */
export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  serif: "SourceSerif4_700Bold",
};
