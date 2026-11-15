import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "onboarding_seen_v1";

/** Apakah layar Get Started sudah pernah dilewati di perangkat ini. */
export async function hasSeenOnboarding(): Promise<boolean> {
  try {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(KEY) === "1";
    return (await SecureStore.getItemAsync(KEY)) === "1";
  } catch {
    return false;
  }
}

export async function markOnboardingSeen(): Promise<void> {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(KEY, "1");
    else await SecureStore.setItemAsync(KEY, "1");
  } catch {
    // tidak fatal: paling buruk Get Started muncul lagi
  }
}
