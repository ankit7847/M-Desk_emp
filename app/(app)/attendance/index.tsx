import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMe } from "@/auth/session";
import { colors, fonts, radius } from "@/ui/theme";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { api, ApiError, filePart } from "@/api/client";
import type { ClockState, VerifyStart } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { clockSummary, isClockedIn } from "@/lib/clock";
import { Button, ErrorBox, Field, Screen, Txt } from "@/ui";

type Verdict = { status?: string; message?: string; at?: string };

// C-01..C-04. Two calls: verify-start (token + what the policy needs), then multipart POST with photo + location.
// The server sets the time and the verdict; the phone never does.
export default function ClockIn() {
  const load = useCallback(async () => {
    const r = await api<ClockState>("/api/hr/me/clock");
    if (__DEV__) console.log("[clock] GET /api/hr/me/clock ->", JSON.stringify(r));
    return r;
  }, []);
  const { data, error, loading, reload } = useLoad(load);
  const sum = data ? clockSummary(data) : null;
  const clockedIn = isClockedIn(data);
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
  const camMode = useRef<"clock" | "preview">("clock");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const lastPhoto = useRef<string | null>(null);
  const pending = useRef<{ start: VerifyStart; coords: Location.LocationObject | null; locationError?: string } | null>(null);

  // Live location: read on load and whenever the user taps Refresh; reused when clocking in/out.
  const [loc, setLoc] = useState<Location.LocationObject | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [locStatus, setLocStatus] = useState<"idle" | "loading" | "ok" | "denied" | "error">("idle");

  const captureLocation = useCallback(async () => {
    setLocStatus("loading");
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        setLocStatus("denied");
        return null;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLoc(pos);
      setLocStatus("ok");
      // Street address is best-effort (not available on web); never let it fail the capture.
      try {
        const g = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        const a = g?.[0];
        if (a) setAddress([a.name, a.street, a.city, a.region].filter(Boolean).join(", ") || null);
      } catch {}
      return pos;
    } catch {
      setLocStatus("error");
      return null;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read device location once on mount
    captureLocation();
  }, [captureLocation]);

  // Open the camera on its own, before clocking in, so the selfie can be taken (and retaken) up front.
  async function openCamera() {
    setMsg(null);
    if (!camPerm?.granted) {
      const p = await requestCam();
      if (!p.granted) {
        setMsg("Camera permission is needed to take a selfie.");
        return;
      }
    }
    camMode.current = "preview";
    setCamOpen(true);
  }

  async function begin() {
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
        // Reuse the location already captured by the section above; refresh it if we don't have one.
        const pos = loc ?? (await captureLocation());
        if (!pos) {
          locationError = locStatus === "denied" ? "PERMISSION_DENIED" : "UNAVAILABLE";
        } else {
          coords = pos;
          if (req.maxAccuracyM && (pos.coords.accuracy ?? 9999) > req.maxAccuracyM) {
            setMsg(`Location is not accurate enough yet (±${Math.round(pos.coords.accuracy ?? 0)} m, need ≤ ${req.maxAccuracyM} m). Move to open sky and try again.`);
            return;
          }
        }
      }
      pending.current = { start, coords, locationError };
      if (req.photo && !lastPhoto.current) {
        if (!camPerm?.granted) {
          const p = await requestCam();
          if (!p.granted) {
            setMsg("Camera permission is needed for clock-in.");
            return;
          }
        }
        camMode.current = "clock";
        setCamOpen(true);
      } else {
        await submit(lastPhoto.current);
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
    lastPhoto.current = pic.uri;
    setPhotoUri(pic.uri);
    // Taken from the camera button up front: just keep the selfie, don't clock in yet.
    if (camMode.current === "preview") return;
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
    if (photoUri) form.append("photo", await filePart(photoUri, "clock.jpg", "image/jpeg"), "clock.jpg");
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
    lastPhoto.current = null;
    setPhotoUri(null);
    reload();
  }

  function handleError(e: unknown) {
    if (e instanceof ApiError) {
      setMsg(e.message);
      // TODO(api): confirm the code the server uses for "outside the area" (design C-04) and show the reason box only for it.
      if (/outside|area|geofence|reason/i.test(`${e.code} ${e.message}`)) setNeedReason(true);
    } else {
      console.warn("clock failed", e);
      setMsg(`Clock-${action === "IN" ? "in" : "out"} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const me = useMe();
  const name = me.employee?.name ?? "";
  // Employer name: accept whichever key the backend uses (string or { name }).
  const nameOf = (v: any): string => (typeof v === "string" ? v : v?.name ?? v?.title ?? v?.legalName ?? "");
  const emp: any = me.employee ?? {};
  // Find any field whose key names a company/organisation; ignore *Id / *Code keys.
  const findCompany = (obj: any): string => {
    if (!obj || typeof obj !== "object") return "";
    for (const k of Object.keys(obj)) {
      if (/(id|code)$/i.test(k)) continue;
      if (/(company|organi[sz]ation|employer|firm)/i.test(k)) {
        const n = nameOf(obj[k]).trim();
        if (n.length > 1) return n;
      }
    }
    return "";
  };
  const company = findCompany(emp) || findCompany(me) || emp.department?.name || "";
  if (__DEV__) console.log("[me] employee keys ->", Object.keys(emp), "| company resolved ->", company);

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />

      {/* Live location (C-01): read on this device and sent with the punch */}
      <View style={{ backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
        <View style={{ height: 96, backgroundColor: "#EDEFE8", alignItems: "center", justifyContent: "center" }}>
          <View style={{ position: "absolute", left: 40, right: 40, top: 48, height: 3, backgroundColor: "#fff", transform: [{ rotate: "-18deg" }] }} />
          <View style={{ position: "absolute", left: 90, top: 0, bottom: 0, width: 3, backgroundColor: "#fff" }} />
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: locStatus === "ok" ? "rgba(46,160,100,0.18)" : "rgba(192,57,43,0.12)", borderWidth: 1, borderColor: locStatus === "ok" ? "rgba(46,160,100,0.5)" : colors.border, alignItems: "center", justifyContent: "center" }}>
            {locStatus === "loading" ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="location" size={24} color={locStatus === "ok" ? "#1E9B5A" : "#C0392B"} />}
          </View>
          {locStatus === "ok" && loc ? (
            <View style={{ position: "absolute", left: 8, bottom: 8, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
              <Ionicons name="checkmark-circle" size={12} color="#1E9B5A" />
              <Text style={{ fontFamily: fonts.medium, fontSize: 10, color: colors.text }}>±{Math.round(loc.coords.accuracy ?? 0)} m</Text>
            </View>
          ) : null}
        </View>
        <View style={{ padding: 12, gap: 5 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Txt size={13} bold>Your location</Txt>
            <Pressable onPress={captureLocation} disabled={locStatus === "loading"} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 5, opacity: locStatus === "loading" ? 0.5 : 1 }}>
              <Ionicons name="refresh" size={15} color={colors.primary} />
              <Txt size={12} bold color={colors.primary}>Refresh</Txt>
            </Pressable>
          </View>
          {locStatus === "ok" && loc ? (
            <>
              {address ? <Txt size={12}>{address}</Txt> : null}
              <Txt size={11} muted>{loc.coords.latitude.toFixed(5)}, {loc.coords.longitude.toFixed(5)} · ±{Math.round(loc.coords.accuracy ?? 0)} m</Txt>
            </>
          ) : locStatus === "loading" ? (
            <Txt size={11} muted>Getting your location…</Txt>
          ) : locStatus === "denied" ? (
            <Txt size={11} color={colors.danger}>Location permission denied. Enable it to clock {clockedIn ? "out" : "in"}.</Txt>
          ) : locStatus === "error" ? (
            <Txt size={11} color={colors.danger}>Couldn't get your location. Tap Refresh to try again.</Txt>
          ) : (
            <Txt size={11} muted>Location is captured when you clock {clockedIn ? "out" : "in"}.</Txt>
          )}
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        {me.employee?.code ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Ionicons name="id-card-outline" size={14} color={colors.muted} />
            <Txt size={11} muted>{me.employee.code}</Txt>
          </View>
        ) : <View />}
        {company ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 }}>
            <Ionicons name="business-outline" size={14} color={colors.muted} />
            <Txt size={11} muted style={{ flexShrink: 1, textAlign: "right" }}>{company}</Txt>
          </View>
        ) : null}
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

      {/* Camera option: take the clock-in selfie up front. If taken, it's reused when you clock in. */}
      {photoUri ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10 }}>
          <Image source={{ uri: photoUri }} style={{ width: 52, height: 52, borderRadius: radius.sm, backgroundColor: "#EDEFE8" }} />
          <View style={{ flex: 1 }}>
            <Txt size={13} bold>Selfie ready</Txt>
            <Txt size={11} muted>Used when you clock {clockedIn ? "out" : "in"}</Txt>
          </View>
          <Pressable onPress={openCamera} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 6, paddingHorizontal: 10 }}>
            <Ionicons name="refresh" size={16} color={colors.primary} />
            <Txt size={13} bold color={colors.primary}>Retake</Txt>
          </Pressable>
        </View>
      ) : (
        <Button title="" icon="camera-outline" variant="outline" onPress={openCamera} />
      )}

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
