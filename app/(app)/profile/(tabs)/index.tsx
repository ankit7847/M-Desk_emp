import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { useRouter } from "expo-router";
import { api, ApiError } from "@/api/client";
import { mask, toAddress, toEmergency, useProfile } from "@/lib/profile";
import { fmtDate } from "@/lib/format";
import { cap } from "@/lib/data";
import { ErrorBox } from "@/ui";
import { AddTile, InfoField, ProfileShell, RecordCard, type SectionIcon, SectionIcons, SheetHeading } from "@/ui/profile";

type Key = "personal" | "address" | "contact" | "details" | "family" | "children" | "education" | "bank";
const SECTIONS: readonly { key: Key; icon: SectionIcon; label: string }[] = [
  { key: "personal", icon: "person", label: "Personal Details" },
  { key: "address", icon: "home", label: "Address Details" },
  { key: "contact", icon: "call", label: "Contact Details" },
  { key: "details", icon: "id-card", label: "Personal Details" },
  { key: "family", icon: "people", label: "Family Details" },
  { key: "children", icon: { mci: "baby-face" }, label: "Children Details" },
  { key: "education", icon: "school", label: "Education" },
  { key: "bank", icon: "card", label: "Bank Details" },
];

/**
 * A titled block of read-only fields. `edit` names the form in profile/edit (?form=...) when the employee may change it;
 * `action` is the link text ("Edit" unless set); `sub` draws a smaller heading (e.g. one child under "Children Details");
 * `cards` are bordered "Label : value" records under the heading (e.g. each qualification).
 */
type Card = { key: string; title?: string; rows: [string, string | undefined][]; onRemove?: () => void; onEdit?: () => void };
type Group = { heading: string; edit?: string; action?: string; sub?: boolean; fields: [string, string | undefined][]; cards?: Card[] };

/** Yes/No confirm that also works in the browser preview (Alert buttons do nothing on web). */
function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === "web") { if (window.confirm(`${title}

${message}`)) onYes(); return; }
  Alert.alert(title, message, [{ text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: onYes }]);
}

const yesNo = (v: unknown) => (v === true ? "Yes" : v === false ? "No" : v ? String(v) : "");


// M-01 my profile: pick a section from the icon row. Editable groups send a change request to HR.
export default function ProfileSummary() {
  const router = useRouter();
  const { employee: e, changes, error, loading, reload } = useProfile();
  const [section, setSection] = useState<Key>("personal");
  const [actionError, setActionError] = useState<string | null>(null);
  const current = SECTIONS.find((s) => s.key === section)!;
  const edit = (form: string) => router.push({ pathname: "/(app)/profile/edit", params: { form } } as any);

  const present = toAddress(e.presentAddress ?? e.currentAddress ?? e.address);
  const permanent = toAddress(e.permanentAddress);
  const emergency = toEmergency(e.emergencyContact);
  // TODO(api): confirm the spouse {} and children[] shapes in GET /api/profile.
  const spouse: Record<string, any> = e.spouse && typeof e.spouse === "object" ? e.spouse : {};
  const children: any[] = Array.isArray(e.children) ? e.children : [];
  // TODO(api): confirm the education[] shape in GET /api/profile. Older backends only have one `qualification` value.
  const education: any[] = Array.isArray(e.education) ? e.education : [];

  // Removing a qualification is a change request too; HR approves before it disappears.
  const removeEducation = (item: any) =>
    confirm("Remove qualification?", "HR will review the request before it is removed.", async () => {
      setActionError(null);
      try {
        await api("/api/profile/changes", { json: { section: "education", changes: { removeEducation: item.id } } });
        router.push("/(app)/profile/changes" as any);
      } catch (x) { setActionError(x instanceof ApiError ? x.message : "Could not reach the server."); }
    });
  const educationCards: Card[] = education.length
    ? education.map((q, i) => ({
        key: String(q.id ?? i),
        title: String(q.level ?? q.title ?? "Qualification"),
        onRemove: q.id ? () => removeEducation(q) : undefined,
        rows: [
          ["Institution Name", q.institutionName ?? q.institution],
          ["Education Name", q.educationName ?? q.degree ?? q.course],
          ["Country", q.country],
          ["Academic FromTo", q.academicFromTo ?? [q.fromYear ?? q.from, q.toYear ?? q.to].filter(Boolean).join(" - ")],
          ["GPA/Grade Point Average", q.gpa != null ? String(q.gpa) : ""],
          ["Highest Qualification", yesNo(q.highestQualification ?? q.isHighest)],
          ["Education Status", cap(q.status ?? q.educationStatus)],
          ["Major", q.major ?? q.specialization],
        ],
      }))
    : e.qualification
      ? [{ key: "qualification", title: "Qualification", rows: [["Highest Qualification", cap(e.qualification)]] }]
      : [];

  // Submission remarks / status come from the latest bank change request (HR's decision note once reviewed).
  const bankRequest = changes.filter((c) => c.section === "bank").sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")))[0];

  const content: Record<Key, Group[]> = {
    personal: [{ heading: "Employee Information", edit: "personal", fields: [["Nationality", e.nationality], ["Religion", e.religion]] }],
    address: [
      { heading: "Present Address", edit: "presentAddress", fields: [["Address 1", present.address1], ["Address 2", present.address2], ["Address 3 (Optional)", present.address3], ["Postal Code", present.postalCode], ["Country", present.country]] },
      { heading: "Permanent Address", edit: "permanentAddress", fields: [["Address 1", permanent.address1], ["Address 2", permanent.address2], ["Address 3 (Optional)", permanent.address3], ["Postal Code", permanent.postalCode], ["City", permanent.city], ["State", permanent.state], ["Country", permanent.country]] },
    ],
    contact: [
      { heading: "Contact Information", edit: "contact", fields: [["Home phone", e.homePhone], ["Mobile", e.phone ?? e.mobile], ["Email Address", e.personalEmail ?? e.email]] },
      { heading: "Emergency Contact Information", edit: "emergency", fields: [["Contact Person", emergency.name], ["Relationship", emergency.relationship], ["phone", emergency.phone]] },
    ],
    details: [{ heading: "Person Details", edit: "details", fields: [["Gender", cap(e.gender)], ["Marital Status", cap(e.maritalStatus)], ["Blood Group", e.bloodGroup], ["Aadhaar No", mask(e.aadhaarNumber)], ["Pan No", mask(e.panNumber)]] }],
    family: [{ heading: "Spouse Details", edit: "spouse", fields: [["Name", spouse.name], ["D.O.B", spouse.dateOfBirth ? fmtDate(spouse.dateOfBirth) : ""], ["Occupation", spouse.occupation], ["Phone", spouse.phone ?? spouse.mobile]] }],
    children: [
      { heading: "Children Details", edit: "child", action: "Add", fields: [] },
      ...children.map((c, i): Group => ({ heading: String(c.name ?? `Child ${i + 1}`), sub: true, fields: [["Date of Birth", c.dateOfBirth ? fmtDate(c.dateOfBirth) : ""], ["Gender", cap(c.gender)], ["Birth Certificate No", c.birthCertificateNo], ["Indian Citizen", yesNo(c.indianCitizen)]] })),
    ],
    education: [{ heading: "Education Details", edit: "education", action: "Add", fields: [], cards: educationCards }],
    bank: [{
      heading: "Bank Details",
      fields: [],
      cards: [{
        key: "bank",
        onEdit: () => edit("bank"),
        rows: [
          ["Bank Name", e.bankName],
          ["IFSC Code", e.bankIfsc],
          ["Account No", mask(e.bankAccountNumber)],
          ["Account Holder Name", e.bankAccountName],
          ["PAN Linked with Aadhar", yesNo(e.panLinkedWithAadhaar ?? e.panAadhaarLinked)],
          ["Account Type", cap(e.bankAccountType ?? e.accountType)],
          ["Submission Remarks", bankRequest?.decisionNote ?? bankRequest?.note],
          ["Status", bankRequest ? cap(bankRequest.status) : ""],
        ],
      }],
    }],
  };

  return (
    <ProfileShell title={current.label} top={<SectionIcons items={SECTIONS} value={section} onChange={setSection} />} onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error ?? actionError} />
      {content[section].map((g, i) => (
        <View key={`${g.heading}-${i}`} style={{ marginTop: i ? 20 : 0 }}>
          <SheetHeading title={g.heading} size={g.sub ? 16 : 20} action={g.action} onEdit={g.edit ? () => edit(g.edit!) : undefined} />
          {g.fields.map(([label, value]) => <InfoField key={label} label={label} value={value} />)}
          {g.cards?.length ? <View style={{ gap: 12, marginTop: 6 }}>{g.cards.map((c) => <RecordCard key={c.key} title={c.title} rows={c.rows} onRemove={c.onRemove} onEdit={c.onEdit} />)}</View> : null}
        </View>
      ))}

      {section !== "bank" ? (
        <View style={{ marginTop: 16 }}>
          <SheetHeading title="Attached Documents" />
          <AddTile label="Add a document" onPress={() => router.push("/(app)/documents" as any)} />
        </View>
      ) : null}
    </ProfileShell>
  );
}
