import { Platform } from "react-native";

// Mesma paleta do frontend web (styles.css).
export const colors = {
  bg: "#10110f",
  surface: "#191a17",
  surface2: "#22231f",
  line: "#33342e",
  text: "#f4f0e7",
  muted: "#a5a397",
  placeholder: "#74746c",
  input: "#121310",
  accent: "#d9f36a",
  accentInk: "#191b10",
  gold: "#f3ca68",
  danger: "#ff8b83",
};

export const radius = 18;
export const serif = Platform.select({ ios: "Georgia", default: "serif" });
