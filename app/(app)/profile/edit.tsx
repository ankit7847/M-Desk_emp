import { useEffect, useState } from "react";
import { type KeyboardTypeOptions, ScrollView, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, ApiError } from "@/api/client";
import { toAddress, toEmergency, useProfile } from "@/lib/profile";
import { ErrorBox } from "@/ui";
import { FormCheckbox, FormDate, FormInput, FormSelect, SubmitButton } from "@/ui/form";
import { colors } from "@/ui/theme";

type Values = Record<string, string>;
type Form = {
  title: string;
  /** Change-request section sent to the server. */
  section: string;
  fields: { key: string; label: string; optional?: boolean; options?: readonly string[]; placeholder?: string; type?: "date" | "checkbox"; multiline?: boolean; smallLabel?: boolean; keyboardType?: KeyboardTypeOptions; autoCapitalize?: "none" | "characters" | "words" }[];
  read: (e: Record<string, any>) => Values;
  /** Shape of `changes` in the request body. */
  build: (v: Values) => Record<string, unknown>;
  /** Cross-field check; a message keeps Submit disabled and is shown above it. */
  validate?: (v: Values) => string | null;
  /** Field sent as the request's `note` (for HR) instead of inside `changes`. */
  noteKey?: string;
};

const YES_NO = ["Yes", "No"] as const;
const GENDERS = ["Male", "Female", "Other"] as const;
const NATIONALITIES = ["Indian", "Nepalese", "Bhutanese", "Bangladeshi", "Sri Lankan", "Other"] as const;
const EDUCATIONS = ["10th", "12th", "Diploma", "B.A", "B.Com", "B.Sc", "B.Tech / B.E", "BBA", "BCA", "M.A", "M.Com", "M.Sc", "M.Tech / M.E", "MBA", "MCA", "Ph.D", "Other"] as const;
const COUNTRIES = ["India", "Nepal", "Bhutan", "Bangladesh", "Sri Lanka", "United Arab Emirates", "Singapore", "United Kingdom", "United States", "Canada", "Australia", "Germany", "Other"] as const;
const RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Buddhist", "Jain", "Parsi", "Jewish", "Other", "Prefer not to say"] as const;

// Per the design, only Address 1 of the present address is required; the permanent address is all optional.
const ADDRESS_FIELDS: Form["fields"] = [
  { key: "address1", label: "Address 1" },
  { key: "address2", label: "Address 2", optional: true },
  { key: "address3", label: "Address 3 (Optional)", optional: true },
  { key: "postalCode", label: "Postal Code", optional: true, keyboardType: "number-pad" },
];

// One form per Edit link on the profile. Every save is a change request; HR approves before the record changes.
// TODO(api): confirm the change field names with the backend (/api/profile/changes).
const FORMS: Record<string, Form> = {
  personal: {
    title: "Personal Detail",
    section: "personal",
    fields: [{ key: "nationality", label: "Nationality", options: NATIONALITIES }, { key: "religion", label: "Religion", optional: true, options: RELIGIONS }],
    read: (e) => ({ nationality: String(e.nationality ?? ""), religion: String(e.religion ?? "") }),
    build: (v) => v,
  },
  details: {
    title: "Personal Detail",
    section: "personal",
    fields: [
      { key: "gender", label: "Gender", options: GENDERS },
      { key: "maritalStatus", label: "Marital Status", optional: true, options: ["Single", "Married", "Divorced", "Widowed"] },
      { key: "bloodGroup", label: "Blood Group", optional: true, options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
      // Shown masked, so they start empty; a blank one is left out of the request and HR keeps the current number.
      { key: "aadhaarNumber", label: "Aadhaar Number", optional: true, keyboardType: "number-pad" },
      { key: "panNumber", label: "Pan Number", optional: true, autoCapitalize: "characters" },
    ],
    read: (e) => ({ gender: String(e.gender ?? ""), maritalStatus: String(e.maritalStatus ?? ""), bloodGroup: String(e.bloodGroup ?? ""), aadhaarNumber: "", panNumber: "" }),
    build: (v) => Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== "" || (k !== "aadhaarNumber" && k !== "panNumber"))),
  },
  spouse: {
    title: "SPOUSE DETAILS",
    section: "family",
    fields: [
      { key: "name", label: "Name", autoCapitalize: "words" },
      { key: "dateOfBirth", label: "D.O.B", optional: true, keyboardType: "numbers-and-punctuation" },
      { key: "occupation", label: "Occupation", optional: true, autoCapitalize: "words" },
      { key: "phone", label: "Phone", optional: true, keyboardType: "phone-pad" },
    ],
    read: (e) => {
      const s = e.spouse && typeof e.spouse === "object" ? e.spouse : {};
      return { name: String(s.name ?? ""), dateOfBirth: String(s.dateOfBirth ?? "").slice(0, 10), occupation: String(s.occupation ?? ""), phone: String(s.phone ?? s.mobile ?? "") };
    },
    build: (v) => ({ spouse: v }),
  },
  bank: {
    title: "BANK DETAILS",
    section: "bank",
    fields: [
      { key: "bankName", label: "Bank Name", autoCapitalize: "words" },
      { key: "bankIfsc", label: "IFSC Code", autoCapitalize: "characters" },
      // Shown masked, so it starts empty: HR needs the full number for a change.
      { key: "bankAccountNumber", label: "Account Number", keyboardType: "number-pad" },
      { key: "confirmAccountNumber", label: "Confirm Account Number", keyboardType: "number-pad" },
      { key: "bankAccountName", label: "Account Holder Name", autoCapitalize: "words" },
      { key: "bankAccountType", label: "Account Type", options: ["Savings", "Current", "Salary"] },
      { key: "panLinkedWithAadhaar", label: "PAN Linked with Aadhar", options: YES_NO },
      { key: "remarks", label: "Remarks", optional: true, multiline: true },
    ],
    read: (e) => ({
      bankName: String(e.bankName ?? ""),
      bankIfsc: String(e.bankIfsc ?? ""),
      bankAccountNumber: "",
      confirmAccountNumber: "",
      bankAccountName: String(e.bankAccountName ?? ""),
      bankAccountType: String(e.bankAccountType ?? ""),
      panLinkedWithAadhaar: e.panLinkedWithAadhaar === true ? "Yes" : e.panLinkedWithAadhaar === false ? "No" : "",
      remarks: "",
    }),
    validate: (v) => (v.confirmAccountNumber && v.bankAccountNumber !== v.confirmAccountNumber ? "Account numbers do not match." : null),
    noteKey: "remarks",
    // The confirmation and remarks are not profile fields.
    build: ({ panLinkedWithAadhaar, confirmAccountNumber: _c, remarks: _r, ...v }) => ({ ...v, panLinkedWithAadhaar: panLinkedWithAadhaar === "Yes" }),
  },
  education: {
    title: "Educational Detail",
    section: "education",
    fields: [
      { key: "institutionName", label: "Institution Name", autoCapitalize: "words" },
      { key: "academicFromTo", label: "Academic FromTo", keyboardType: "numbers-and-punctuation" },
      { key: "educationName", label: "Education Name", options: EDUCATIONS, placeholder: "---Select Education---" },
      { key: "country", label: "Country", options: COUNTRIES, placeholder: "---Select Country---" },
      { key: "gpa", label: "GPA/Grade Point Average", optional: true, keyboardType: "decimal-pad" },
      { key: "major", label: "Major", optional: true, autoCapitalize: "words" },
      { key: "highestQualification", label: "Highest Qualification", optional: true, type: "checkbox" },
    ],
    read: () => ({ institutionName: "", academicFromTo: "", educationName: "", country: "", gpa: "", major: "", highestQualification: "" }),
    build: ({ highestQualification, ...v }) => ({ addEducation: { ...v, highestQualification: highestQualification === "Yes" } }),
  },
  child: {
    title: "Children Detail",
    section: "children",
    fields: [
      { key: "name", label: "Name", autoCapitalize: "words" },
      { key: "dateOfBirth", label: "Date Of Birth", type: "date" },
      { key: "gender", label: "Gender", options: GENDERS, placeholder: "---SELECT GENDER---" },
      { key: "birthCertificateNo", label: "Birth Certificate No", optional: true, autoCapitalize: "characters" },
      { key: "indianCitizen", label: "Indian Citizen", options: YES_NO, placeholder: "--SELECT CITIZEN--" },
    ],
    read: () => ({ name: "", dateOfBirth: "", gender: "", birthCertificateNo: "", indianCitizen: "" }),
    build: ({ indianCitizen, ...v }) => ({ addChild: { ...v, indianCitizen: indianCitizen === "Yes" } }),
  },
  presentAddress: {
    title: "Address Detail",
    section: "address",
    fields: [...ADDRESS_FIELDS, { key: "country", label: "Country", optional: true }],
    read: (e) => { const a = toAddress(e.presentAddress ?? e.currentAddress ?? e.address); return { address1: a.address1, address2: a.address2, address3: a.address3, postalCode: a.postalCode, country: a.country }; },
    build: (v) => ({ presentAddress: v }),
  },
  permanentAddress: {
    title: "Address Detail",
    section: "address",
    fields: [...ADDRESS_FIELDS, { key: "city", label: "City" }, { key: "state", label: "State" }, { key: "country", label: "Country" }].map((f) => ({ ...f, optional: true })),
    read: (e) => { const { address1, address2, address3, postalCode, city, state, country } = toAddress(e.permanentAddress); return { address1, address2, address3, postalCode, city, state, country }; },
    build: (v) => ({ permanentAddress: v }),
  },
  contact: {
    title: "Contact Detail",
    section: "contact",
    fields: [
      { key: "homePhone", label: "Home phone", optional: true, keyboardType: "phone-pad" },
      { key: "phone", label: "Mobile", optional: true, keyboardType: "phone-pad" },
      { key: "personalEmail", label: "Email Address", keyboardType: "email-address", autoCapitalize: "none" },
    ],
    read: (e) => ({ homePhone: String(e.homePhone ?? ""), phone: String(e.phone ?? e.mobile ?? ""), personalEmail: String(e.personalEmail ?? e.email ?? "") }),
    build: (v) => v,
  },
  emergency: {
    title: "Contact Detail",
    section: "contact",
    fields: [
      { key: "name", label: "Contact Person", optional: true, smallLabel: true, autoCapitalize: "words" },
      { key: "phone", label: "phone", optional: true, keyboardType: "phone-pad" },
      { key: "relationship", label: "Relationship", autoCapitalize: "words" },
    ],
    read: (e) => toEmergency(e.emergencyContact),
    build: (v) => ({ emergencyContact: v }),
  },
};

export default function EditProfile() {
  const router = useRouter();
  const { form: formKey } = useLocalSearchParams<{ form?: string }>();
  const form = FORMS[formKey ?? ""] ?? FORMS.contact;
  const { employee: e, loading } = useProfile();
  const insets = useSafeAreaInsets();

  const [v, setV] = useState<Values>({});
  const [orig, setOrig] = useState<Values>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    const now = form.read(e);
    setOrig(now); setV(now);
    // Fill the form once, when the profile has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, form]);

  const dirty = form.fields.some((f) => (v[f.key] ?? "") !== (orig[f.key] ?? ""));
  const complete = form.fields.every((f) => f.optional || (v[f.key] ?? "").trim());
  const invalid = form.validate?.(v) ?? null;

  async function submit() {
    setBusy(true); setErr(null);
    try {
      const clean = Object.fromEntries(form.fields.map((f) => [f.key, (v[f.key] ?? "").trim()]));
      const note = form.noteKey ? clean[form.noteKey] : "";
      await api("/api/profile/changes", { json: { section: form.section, changes: form.build(clean), ...(note ? { note } : {}) } });
      router.replace("/(app)/profile/changes" as any);
    } catch (x) { setErr(x instanceof ApiError ? x.message : "Could not reach the server."); }
    finally { setBusy(false); }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.primary }}>
      <Stack.Screen options={{ title: form.title }} />
      <View style={{ flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: "hidden" }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 24, gap: 18 }} keyboardShouldPersistTaps="handled">
          {form.fields.map((f) => {
            const set = (t: string) => setV((p) => ({ ...p, [f.key]: t }));
            if (f.type === "checkbox") return <FormCheckbox key={f.key} label={f.label} value={v[f.key] === "Yes"} onChange={(on) => set(on ? "Yes" : "")} />;
            if (f.type === "date") return <FormDate key={f.key} label={f.label} required={!f.optional} value={v[f.key] ?? ""} onChange={set} />;
            return f.options ? (
              <FormSelect key={f.key} label={f.label} required={!f.optional} value={v[f.key] ?? ""} options={f.options} placeholder={f.placeholder} onChange={set} />
            ) : (
              <FormInput key={f.key} label={f.label} required={!f.optional} placeholder={f.label} value={v[f.key] ?? ""} onChangeText={set} keyboardType={f.keyboardType} autoCapitalize={f.autoCapitalize} multiline={f.multiline} smallLabel={f.smallLabel} maxLength={f.multiline ? 500 : 120} />
            );
          })}
          <ErrorBox message={invalid ?? err} />
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
          <SubmitButton onPress={submit} loading={busy} disabled={!dirty || !complete || !!invalid} />
        </View>
      </View>
    </View>
  );
}
