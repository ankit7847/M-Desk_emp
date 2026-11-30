import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { mask, useProfile } from "@/lib/profile";
import { cap } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { ErrorBox } from "@/ui";
import { AddTile, InfoField, ProfileShell, SectionIcons, SheetHeading } from "@/ui/profile";

type Key = "personal" | "address" | "contact" | "job" | "family" | "education" | "bank";
const SECTIONS = [
  { key: "personal", icon: "person", label: "Personal Details" },
  { key: "address", icon: "home", label: "Address" },
  { key: "contact", icon: "call", label: "Contact Details" },
  { key: "job", icon: "briefcase", label: "Employment Details" },
  { key: "family", icon: "people", label: "Family Details" },
  { key: "education", icon: "school", label: "Education" },
  { key: "bank", icon: "card", label: "Bank & Statutory" },
] as const;

const date = (v?: string | null) => (v ? fmtDate(v) : "");

// M-01 my profile: pick a section from the icon row; contact and address can be edited (HR approves).
export default function ProfileSummary() {
  const router = useRouter();
  const { employee: e, error, loading, reload } = useProfile();
  const [section, setSection] = useState<Key>("personal");
  const current = SECTIONS.find((s) => s.key === section)!;
  const edit = () => router.push({ pathname: "/(app)/profile/edit", params: { section: section === "personal" ? "personal" : "contact" } } as any);

  const content: Record<Key, { heading: string; fields: [string, string | undefined][]; editable?: boolean }> = {
    personal: { heading: "Employee Information", editable: true, fields: [["Nationality", e.nationality], ["Religion", e.religion]] },
    address: { heading: "Current Address", editable: true, fields: [["Current address", e.currentAddress ?? e.address], ["Work location", e.location]] },
    contact: { heading: "Contact Information", editable: true, fields: [["Mobile number", e.phone ?? e.mobile], ["Personal email", e.personalEmail], ["Work email", e.email]] },
    job: { heading: "Job Information", fields: [["Employee code", e.code], ["Designation", e.position?.title], ["Department", e.department?.name], ["Reporting manager", e.manager?.name], ["Date of joining", date(e.joiningDate)], ["Employment type", cap(e.employmentType)], ["Work mode", cap(e.workMode)]] },
    family: { heading: "Family & Emergency", fields: [["Father's name", e.fatherName], ["Emergency contact", e.emergencyContact]] },
    education: { heading: "Qualification", fields: [["Highest qualification", cap(e.qualification)]] },
    bank: { heading: "Bank Account", fields: [["Account holder", e.bankAccountName], ["Bank", e.bankName], ["Branch", e.bankBranch], ["Account number", mask(e.bankAccountNumber)], ["IFSC", e.bankIfsc], ["PAN", mask(e.panNumber)], ["UAN", e.uanNumber]] },
  };
  const c = content[section];

  return (
    <ProfileShell title={current.label} top={<SectionIcons items={SECTIONS} value={section} onChange={setSection} />} onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      <SheetHeading title={c.heading} onEdit={c.editable ? edit : undefined} />
      {c.fields.map(([label, value]) => <InfoField key={label} label={label} value={value} />)}

      <View style={{ marginTop: 16 }}>
        <SheetHeading title="Attached Documents" />
        <AddTile label="Add a document" onPress={() => router.push("/(app)/documents" as any)} />
      </View>

    </ProfileShell>
  );
}
