import { useCallback, useRef, useState } from "react";
import { Modal, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { api, ApiError, filePart } from "@/api/client";
import type { ClockState, VerifyStart } from "@/api/types";
import { useLoad } from "@/lib/useLoad";
import { clockSummary } from "@/lib/clock";
import { Button, Card, Chip, ErrorBox, Field, Row, Screen, Txt } from "@/ui";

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
  const pending = useRef<{ start: VerifyStart; coords: Location.LocationObject | null; locationError?: string } | null>(null);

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

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <ErrorBox message={error} />
      <Card>
        <Row>
          <Txt>In {sum?.in ?? "--:--"}</Txt>
          <Txt>Out {sum?.out ?? "--:--"}</Txt>
          <Txt bold>Total {sum?.worked ?? "--"}</Txt>
        </Row>
      </Card>
      <Field label="Remarks (optional)" value={remarks} onChangeText={setRemarks} />
      {needReason ? <Field label="Reason (you're outside the office area)" value={exceptionReason} onChangeText={setExceptionReason} multiline maxLength={500} /> : null}
      <ErrorBox message={msg} />
      {verdict ? (
        <Card>
          <Row>
            <Txt bold>Recorded</Txt>
            <Chip label={verdict.status ?? "OK"} tone={verdict.status === "VERIFIED" ? "ok" : "warn"} />
          </Row>
          {verdict.message ? <Txt muted>{verdict.message}</Txt> : null}
        </Card>
      ) : null}
      <Button title={action === "IN" ? "Clock in" : "Clock out"} variant={action === "IN" ? "primary" : "danger"} onPress={begin} loading={busy} />

      <Modal visible={camOpen} animationType="slide" onRequestClose={() => setCamOpen(false)}>
        <View style={{ flex: 1, backgroundColor: "#000" }}>
          <CameraView ref={camRef} style={{ flex: 1 }} facing="front" />
          <View style={{ padding: 20, gap: 10 }}>
            <Txt color="#fff" style={{ textAlign: "center" }}>Fit your face in the frame</Txt>
            <Button title="Capture" onPress={capture} />
            <Button title="Cancel" variant="outline" onPress={() => setCamOpen(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
