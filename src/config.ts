// One API host for the whole app. Set EXPO_PUBLIC_API_URL in .env (see .env.example).
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
