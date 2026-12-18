import { Platform } from "react-native";
import Constants from "expo-constants";

/**
 * Origem da API (sem /api no final).
 *
 * 1. EXPO_PUBLIC_API_URL, se definida (obrigatória em builds de produção);
 * 2. em desenvolvimento, o IP do computador que está rodando o Expo, porta 3000;
 * 3. emulador Android -> 10.0.2.2; simulador iOS -> localhost.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");

  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (__DEV__ && host && /^(\d{1,3}\.){3}\d{1,3}$/.test(host)) return `http://${host}:3000`;

  return Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000";
}

export const API_URL = resolveApiUrl();
