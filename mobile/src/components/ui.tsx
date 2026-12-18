import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl,
  ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { assetUrl } from "../api";
import { fmtDate, fromISO, stars, toISO } from "../format";
import { colors, radius, serif } from "../theme";

/* ---------- Tela com rolagem, carregando/erro e puxar para atualizar ---------- */

interface LoadState {
  data: unknown;
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  refresh(): void;
  reload(): void;
}

export function Screen({ load, children }: { load?: LoadState; children?: React.ReactNode }) {
  const showSpinner = load && load.loading && load.data === null;
  const showError = load && load.error !== null && load.data === null;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={styles.screen}
        keyboardShouldPersistTaps="handled"
        refreshControl={load ? <RefreshControl refreshing={load.refreshing} onRefresh={load.refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface2} /> : undefined}
      >
        <View style={styles.page}>
          {showSpinner ? (
            <View style={styles.center}><ActivityIndicator color={colors.accent} size="large" /></View>
          ) : showError ? (
            <View>
              <H1>Algo deu errado</H1>
              <ErrorText>{load.error}</ErrorText>
              <Button title="Tentar de novo" variant="ghost" onPress={load.reload} />
            </View>
          ) : children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* ---------- Texto ---------- */

export const H1 = ({ children, style }: { children: React.ReactNode; style?: object }) => <Text style={[styles.h1, style]} accessibilityRole="header">{children}</Text>;
export const H2 = ({ children }: { children: React.ReactNode }) => <Text style={styles.h2} accessibilityRole="header">{children}</Text>;
export const H3 = ({ children }: { children: React.ReactNode }) => <Text style={styles.h3}>{children}</Text>;
export const Muted = ({ children, small, style }: { children: React.ReactNode; small?: boolean; style?: object }) => <Text style={[styles.muted, small && { fontSize: 13 }, style]}>{children}</Text>;
export const ErrorText = ({ children }: { children?: React.ReactNode }) => (children ? <Text style={styles.err} accessibilityLiveRegion="polite">{children}</Text> : null);
export const LinkText = ({ children, onPress }: { children: React.ReactNode; onPress(): void }) => <Text style={styles.link} onPress={onPress} accessibilityRole="link">{children}</Text>;

/* ---------- Cartão e botões ---------- */

export const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[styles.card, style]}>{children}</View>;

interface ButtonProps {
  title: string;
  onPress(): void;
  variant?: "primary" | "ghost" | "link" | "danger";
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, variant = "primary", disabled, loading, style }: ButtonProps) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.btn, styles[`btn_${variant}`], off && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}
    >
      {loading ? <ActivityIndicator color={variant === "primary" ? colors.accentInk : colors.text} /> : (
        <Text style={[styles.btnText, variant === "primary" && { color: colors.accentInk }, variant === "link" && { color: colors.muted, fontWeight: "500" }, variant === "danger" && { color: colors.danger, fontWeight: "500" }]}>{title}</Text>
      )}
    </Pressable>
  );
}

/* ---------- Campos ---------- */

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  return (
    <View style={{ marginTop: 14 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.placeholder}
        selectionColor={colors.accent}
        accessibilityLabel={label ?? props.placeholder}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 100, textAlignVertical: "top" }, style]}
      />
    </View>
  );
}

export interface Option { value: string; label: string }

/** Lista de escolha em tela cheia (equivalente ao <select> do web). */
export function Select({ options, value, onChange, label }: { options: Option[]; value: string; onChange(v: string): void; label: string }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={[styles.input, styles.select]}>
        <Text style={{ color: current ? colors.text : colors.placeholder, flex: 1 }} numberOfLines={1}>{current?.label ?? label}</Text>
        <Text style={{ color: colors.muted }}>▾</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(o) => o.value}
              renderItem={({ item }) => (
                <Pressable onPress={() => { onChange(item.value); setOpen(false); }} style={styles.option}>
                  <Text style={{ color: item.value === value ? colors.accent : colors.text, fontSize: 16 }}>{item.label}</Text>
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function DateField({ label, value, onChange, max }: { label: string; value: string; onChange(v: string): void; max?: string }) {
  const maxDate = max ? fromISO(max) : undefined;
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={styles.label}>{label}</Text>
      {Platform.OS === "ios" ? (
        <View style={{ alignItems: "flex-start" }}>
          <DateTimePicker value={fromISO(value)} mode="date" display="compact" themeVariant="dark" maximumDate={maxDate} onChange={(_, d) => { if (d) onChange(toISO(d)); }} />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          style={[styles.input, styles.select]}
          onPress={() => DateTimePickerAndroid.open({
            value: fromISO(value), mode: "date", maximumDate: maxDate,
            onChange: (e, d) => { if (e.type === "set" && d) onChange(toISO(d)); },
          })}
        >
          <Text style={{ color: colors.text, flex: 1 }}>{fmtDate(value)}</Text>
          <Text style={{ color: colors.muted }}>📅</Text>
        </Pressable>
      )}
    </View>
  );
}

/* ---------- Notas ---------- */

export const Stars = ({ rating, size = 15 }: { rating: number | null; size?: number }) =>
  rating ? <Text style={{ color: colors.gold, fontSize: size, letterSpacing: 1 }} accessibilityLabel={`Nota ${rating} de 5`}>{stars(rating)}</Text> : null;

export function StarPicker({ value, onChange }: { value: number; onChange(n: number): void }) {
  return (
    <View style={{ flexDirection: "row", gap: 4 }} accessibilityRole="radiogroup" accessibilityLabel="Nota">
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} hitSlop={4} onPress={() => onChange(n)} accessibilityRole="radio" accessibilityState={{ selected: value === n }} accessibilityLabel={`${n} ${n === 1 ? "estrela" : "estrelas"}`}>
          <Text style={{ fontSize: 38, color: n <= value ? colors.gold : colors.line }}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Bar({ label, n, max }: { label: string; n: number; max: number }) {
  return (
    <View style={styles.bar}>
      <Text style={styles.barLabel} numberOfLines={1}>{label}</Text>
      <View style={styles.barTrack}><View style={[styles.barFill, { width: `${(n / max) * 100}%` }]} /></View>
      <Text style={styles.barCount}>{n}</Text>
    </View>
  );
}

/* ---------- Pôster (cai para um cartaz de texto se a imagem falhar) ---------- */

export function Poster({ movie, style }: { movie: { title: string; poster_url: string | null }; style?: StyleProp<ViewStyle> }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [movie.poster_url]);
  return (
    <View style={[styles.poster, style]}>
      {movie.poster_url && !failed ? (
        <Image source={{ uri: assetUrl(movie.poster_url) }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} accessibilityLabel={movie.title} />
      ) : (
        <Text style={styles.posterText} numberOfLines={5}>{movie.title}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 20, paddingBottom: 48, flexGrow: 1 },
  page: { width: "100%", maxWidth: 720, alignSelf: "center" },
  center: { paddingVertical: 80, alignItems: "center" },
  h1: { color: colors.text, fontFamily: serif, fontSize: 32, lineHeight: 36, letterSpacing: -1, marginBottom: 8 },
  h2: { color: colors.text, fontFamily: serif, fontSize: 23, letterSpacing: -0.6, marginTop: 30, marginBottom: 12 },
  h3: { color: colors.text, fontFamily: serif, fontSize: 16, fontWeight: "600", marginBottom: 8 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  err: { color: colors.danger, marginTop: 10, marginBottom: 6 },
  link: { color: colors.accent, textDecorationLine: "underline" },
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius, padding: 18 },
  btn: { minHeight: 46, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10, alignItems: "center", justifyContent: "center", flexDirection: "row" },
  btn_primary: { backgroundColor: colors.accent, marginTop: 16 },
  btn_ghost: { backgroundColor: colors.surface2, borderColor: colors.line, borderWidth: 1 },
  btn_link: { backgroundColor: "transparent", minHeight: 36, paddingHorizontal: 8, paddingVertical: 4 },
  btn_danger: { backgroundColor: "transparent", minHeight: 36, paddingHorizontal: 8, paddingVertical: 4 },
  btnText: { color: colors.text, fontWeight: "700", fontSize: 15 },
  label: { color: colors.muted, fontSize: 14, marginBottom: 6 },
  input: { backgroundColor: colors.input, color: colors.text, borderColor: colors.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  select: { flexDirection: "row", alignItems: "center", gap: 8 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: "70%", paddingTop: 18, paddingBottom: 28, borderColor: colors.line, borderWidth: 1 },
  sheetTitle: { color: colors.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: 1.5, paddingHorizontal: 22, paddingBottom: 8 },
  option: { paddingVertical: 14, paddingHorizontal: 22 },
  bar: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 5 },
  barLabel: { color: colors.muted, fontSize: 13, width: 78 },
  barTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.surface2, overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: colors.accent, borderRadius: 5 },
  barCount: { color: colors.text, fontSize: 13, width: 24, textAlign: "right", fontWeight: "700" },
  poster: { aspectRatio: 2 / 3, borderRadius: 14, backgroundColor: colors.surface2, borderColor: colors.line, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center", padding: 10 },
  posterText: { color: colors.muted, fontFamily: serif, fontSize: 15, textAlign: "center" },
});
