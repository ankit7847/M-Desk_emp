import { useCallback, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMe } from "@/auth/session";
import { colors, fonts, radius } from "@/ui/theme";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { api, ApiError, filePart } from "@/api/client";
import type { ClockState, VerifyStart } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { clockSummary } from "@/lib/clock";
import { Button, ErrorBox, Field, Screen, Txt } from "@/ui";

type Verdict = { status?: string; message?: string; at?: string };

// C-01..C-04. Two calls: verify-start (token + what the policy needs), then multipart POST with photo + location.
// The server sets the time and the verdict; the phone never does.
export default function ClockIn() {
  const load = useCallback(() => api<ClockState>("/api/hr/me/clock"), []);
  const { data, error, loading, reload } = useLoad(load);
  const sum = data ? clockSummary(data) : null;
  const clockedIn = !!sum?.in && !sum?.out;
  const action = clockedIn ? "OUT" : "IN";

  const [remarks, setRemarks] = useState("");
  const [exceptionReason, setExceptionReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [needReason, setNeedReason] = useState(false);

  const [camPerm, requestCam] = useCameraPermissions();
  const camRef = useRef<CameraView>(null);
  const [camOpen, setCamOpen] = useState(false);
  const lastPhoto = useRef<string | null>(null);
  const pending = useRef<{ start: VerifyStart; coords: Location.LocationObject | null; locationError?: string } | null>(null);

  async function begin() {
    lastPhoto.current = null;
    setMsg(null);
    setVerdict(null);
    setBusy(true);
    try {
      const start = await api<VerifyStart>("/api/hr/me/clock/verify-start", { json: { action } });
      const req = start.requirements ?? {};
      if (!req.photo && !req.gps) {
        const r = await api<Verdict>("/api/hr/me/clock", { json: { action, remarks } });
        setVerdict(r);
        reload();
        return;
      }
      let coords: Location.LocationObject | null = null;
      let locationError: string | undefined;
      if (req.gps) {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== "granted") locationError = "PERMISSION_DENIED";
        else {
          try {
            coords = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            if (req.maxAccuracyM && (coords.coords.accuracy ?? 9999) > req.maxAccuracyM) {
              setMsg(`Location is not accurate enough yet (±${Math.round(coords.coords.accuracy ?? 0)} m, need ≤ ${req.maxAccuracyM} m). Move to open sky and try again.`);
              return;
            }
          } catch {
            locationError = "UNAVAILABLE";
          }
        }
      }
      pending.current = { start, coords, locationError };
      if (req.photo) {
        if (!camPerm?.granted) {
          const p = await requestCam();
          if (!p.granted) {
            setMsg("Camera permission is needed for clock-in.");
            return;
          }
        }
        setCamOpen(true);
      } else {
        await submit(null);
      }
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  }

  async function capture() {
    const pic = await camRef.current?.takePictureAsync({ quality: 0.6, skipProcessing: false });
    setCamOpen(false);
    if (!pic) return;
    setBusy(true);
    try {
      await submit(pic.uri);
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  }

  async function submit(photoUri: string | null) {
    lastPhoto.current = photoUri ?? lastPhoto.current;
    photoUri = photoUri ?? lastPhoto.current;
    const p = pending.current;
    if (!p) return;
    const form = new FormData();
    form.append("action", action);
    if (p.start.token) form.append("token", p.start.token);
    if (photoUri) form.append("photo", filePart(photoUri, "clock.jpg", "image/jpeg"), "clock.jpg");
    if (p.coords) {
      form.append("latitude", String(p.coords.coords.latitude));
      form.append("longitude", String(p.coords.coords.longitude));
      form.append("accuracy", String(p.coords.coords.accuracy ?? ""));
    }
    if (p.locationError) form.append("locationError", p.locationError);
    form.append("capturedAt", new Date().toISOString());
    if (remarks) form.append("remarks", remarks);
    if (exceptionReason) form.append("exceptionReason", exceptionReason);
    const r = await api<Verdict>("/api/hr/me/clock", { method: "POST", form });
    setVerdict(r);
    setNeedReason(false);
    setExceptionReason("");
    reload();
  }

  function handleError(e: unknown) {
    if (e instanceof ApiError) {
      setMsg(e.message);
      // TODO(api): confirm the code the server uses for "outside the area" (design C-04) and show the reason box only for it.
      if (/outside|area|geofence|reason/i.test(`${e.code} ${e.message}`)) setNeedReason(true);
    } else {
      console.warn("clock-in failed", e);
      setMsg(`Clock-in failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const me = useMe();
  const name = me.employee?.name ?? "";
  const place = me.employee?.department?.name ?? "";

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />

      {/* map placeholder (C-01): a real map needs a maps key; the pin and accuracy chip are what the design shows */}
      <View style={{ height: 110, borderRadius: radius.md, backgroundColor: "#EDEFE8", overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border }}>
        <View style={{ position: "absolute", left: 40, right: 40, top: 54, height: 3, backgroundColor: "#fff", transform: [{ rotate: "-18deg" }] }} />
        <View style={{ position: "absolute", left: 90, top: 0, bottom: 0, width: 3, backgroundColor: "#fff" }} />
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(46,160,100,0.18)", borderWidth: 1, borderColor: "rgba(46,160,100,0.5)", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="location" size={26} color="#C0392B" />
        </View>
        <View style={{ position: "absolute", left: 8, bottom: 8, backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 10, color: colors.text }}>Location is captured when you clock {clockedIn ? "out" : "in"}</Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 14 }}>
        {me.employee?.code ? <Txt size={10} muted>{me.employee.code}</Txt> : null}
        {place ? <Txt size={10} muted>{place}</Txt> : null}
      </View>

      {/* employee card */}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.primary, padding: 12, gap: 8 }}>
        <Txt bold style={{ textAlign: "center" }}>{name}</Txt>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TimeBox label="In" value={sum?.in ?? "--:--"} on={!!sum?.in} />
          <TimeBox label="Out" value={sum?.out ?? "--:--"} on={!!sum?.out} />
        </View>
        <Txt size={11} style={{ textAlign: "center" }}>Total hours: <Text style={{ fontFamily: fonts.semibold }}>{sum?.worked ?? "--"}</Text></Txt>
      </View>

      <Field label="" icon="create-outline" placeholder="Enter remarks" value={remarks} onChangeText={setRemarks} />

      {verdict ? (
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start", backgroundColor: verdict.status === "VERIFIED" || !verdict.status ? colors.okBg : colors.warnBg, borderRadius: radius.md, padding: 12 }}>
          <Ionicons name={verdict.status === "VERIFIED" || !verdict.status ? "checkmark-circle-outline" : "alert-circle-outline"} size={18} color={verdict.status === "VERIFIED" || !verdict.status ? colors.ok : colors.warn} />
          <View style={{ flex: 1 }}>
            <Txt size={12} bold color={verdict.status === "VERIFIED" || !verdict.status ? colors.ok : colors.warn}>
              {verdict.status === "VERIFIED" || !verdict.status ? "Recorded" : verdict.status === "PENDING_REVIEW" ? "Sent to HR for review" : verdict.status}
            </Txt>
            {verdict.message ? <Txt size={11} muted>{verdict.message}</Txt> : null}
          </View>
        </View>
      ) : null}
      <ErrorBox message={msg} />

      <Button title={action === "IN" ? "Clock in" : `Clock out${sum?.in ? "" : ""}`} icon={action === "IN" ? "log-in-outline" : "log-out-outline"} variant={action === "IN" ? "primary" : "danger"} onPress={begin} loading={busy} />

      {/* C-02 selfie */}
      <Modal visible={camOpen} animationType="slide" onRequestClose={() => setCamOpen(false)}>
        <View style={{ flex: 1, backgroundColor: "#000" }}>
          <CameraView ref={camRef} style={{ flex: 1 }} facing="front" />
          <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", paddingTop: 70 }}>
            <Text style={{ color: "#fff", fontFamily: fonts.medium, fontSize: 13 }}>Fit your face inside the oval</Text>
            <View style={{ marginTop: 40, width: 230, height: 300, borderRadius: 150, borderWidth: 3, borderColor: "#6EE7A8" }} />
          </View>
          <View style={{ position: "absolute", top: 50, left: 16, flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Ionicons name="close" size={24} color="#fff" onPress={() => setCamOpen(false)} />
            <Text style={{ color: "#fff", fontFamily: fonts.semibold }}>Clock-{action === "IN" ? "in" : "out"} selfie</Text>
          </View>
          <View style={{ position: "absolute", bottom: 40, left: 0, right: 0, alignItems: "center" }}>
            <Pressable onPress={capture} style={{ width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: "#fff", alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: "#fff" }} />
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* C-04 outside the area: bottom sheet asking for a reason */}
      <Modal visible={needReason} transparent animationType="slide" onRequestClose={() => setNeedReason(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18, gap: 12 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Txt bold size={16}>You're outside the office area</Txt>
              <Ionicons name="close" size={20} color={colors.muted} onPress={() => setNeedReason(false)} />
            </View>
            <Field label="Reason *" value={exceptionReason} onChangeText={setExceptionReason} multiline maxLength={500} placeholder="e.g. On field duty" />
            <View style={{ flexDirection: "row", gap: 8, backgroundColor: colors.warnBg, padding: 10, borderRadius: radius.md }}>
              <Ionicons name="information-circle-outline" size={16} color={colors.warn} />
              <Txt size={11} color={colors.warn} style={{ flex: 1 }}>This punch goes to HR for review. It still counts while HR looks at it.</Txt>
            </View>
            <ErrorBox message={msg} />
            <Button title="Clock in with reason" icon="checkmark" loading={busy} disabled={exceptionReason.trim().length < 3} onPress={async () => { setBusy(true); try { await submit(null); } catch (e) { handleError(e); } finally { setBusy(false); } }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function TimeBox({ label, value, on }: { label: string; value: string; on?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: on ? colors.okBg : "#F3F4F0", borderRadius: radius.md, borderWidth: 1, borderColor: on ? "#CBE8D8" : colors.border, paddingVertical: 8, alignItems: "center" }}>
      <Txt size={10} muted>{label}</Txt>
      <Txt size={19} bold>{value}</Txt>
    </View>
  );
}
