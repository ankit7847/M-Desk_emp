import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { apiRaw } from "@/api/client";

/** Download an authenticated file and hand it to the system share sheet (open / save). */
export async function downloadAndShare(path: string, filename: string, mimeType = "application/octet-stream") {
  const res = await apiRaw(path);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  file.write(bytes);
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType });
  return file.uri;
}

export type Picked = { uri: string; name: string; type: string } | null;

/** Camera photo (JPEG, compressed). */
export async function takePhoto(): Promise<Picked> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;
  const r = await ImagePicker.launchCameraAsync({ quality: 0.6 });
  if (r.canceled || !r.assets[0]) return null;
  return { uri: r.assets[0].uri, name: "photo.jpg", type: "image/jpeg" };
}

/** Pick a PDF / image from the device. */
export async function pickFile(): Promise<Picked> {
  const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/jpeg", "image/png"], copyToCacheDirectory: true });
  if (r.canceled || !r.assets[0]) return null;
  const a = r.assets[0];
  return { uri: a.uri, name: a.name, type: a.mimeType ?? "application/octet-stream" };
}
