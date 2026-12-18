import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { splitDate } from "../format";
import { useRootNav } from "../navigation";
import { useToast } from "../toast";
import { colors, serif } from "../theme";
import type { Comment, Review } from "../types";
import { Button, ErrorText, Field, LinkText, Muted, Stars } from "./ui";

interface Props {
  review: Review;
  showMovie?: boolean;
  onChanged(): void;
}

export function ReviewCard({ review: r, showMovie = false, onChanged }: Props) {
  const { user } = useAuth();
  const nav = useRootNav();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [count, setCount] = useState(r.comments_count);
  const [loadingComments, setLoadingComments] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const canDelete = !!user && (user.id === r.user_id || user.is_admin);
  const { day, month } = splitDate(r.watched_date);

  async function loadComments() {
    setLoadingComments(true);
    try {
      const cs = await api<Comment[]>(`/reviews/${r.id}/comments`);
      setComments(cs);
      setCount(cs.length);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erro ao carregar comentários");
    } finally {
      setLoadingComments(false);
    }
  }

  async function toggle() {
    if (open) { setOpen(false); return; }
    setOpen(true);
    await loadComments();
  }

  function removeReview() {
    Alert.alert("Excluir esta avaliação?", undefined, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir", style: "destructive", onPress: async () => {
          try { await api(`/reviews/${r.id}`, { method: "DELETE" }); toast("Avaliação excluída"); onChanged(); }
          catch (e) { toast(e instanceof Error ? e.message : "Erro ao excluir"); }
        },
      },
    ]);
  }

  async function removeComment(id: number) {
    try { await api(`/comments/${id}`, { method: "DELETE" }); await loadComments(); }
    catch (e) { toast(e instanceof Error ? e.message : "Erro ao excluir"); }
  }

  async function sendComment() {
    if (!text.trim()) { setError("Escreva um comentário"); return; }
    setError(""); setSending(true);
    try {
      await api(`/reviews/${r.id}/comments`, { method: "POST", body: { text } });
      setText("");
      await loadComments();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao comentar");
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.stub}>
      <View style={styles.date}>
        <Text style={styles.day}>{day}</Text>
        <Text style={styles.month}>{month}</Text>
      </View>
      <View style={{ flex: 1 }}>
        {showMovie ? (
          <Text style={{ color: colors.text }}>
            <Text style={{ fontWeight: "700" }} onPress={() => nav.navigate("Movie", { id: r.movie_id })} accessibilityRole="link">{r.movie.title}</Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>  por {r.user.name}</Text>
          </Text>
        ) : (
          <Text style={{ color: colors.text, fontWeight: "700" }}>{r.user.name}</Text>
        )}
        <View style={{ marginVertical: 3 }}><Stars rating={r.rating} /></View>
        {r.text ? <Text style={styles.body}>{r.text}</Text> : null}

        <View style={styles.actions}>
          <Button variant="link" title={`Comentários (${count})`} onPress={toggle} />
          {canDelete ? <Button variant="danger" title="Excluir" onPress={removeReview} /> : null}
        </View>

        {open ? (
          <View style={styles.comments}>
            {loadingComments && !comments ? <ActivityIndicator color={colors.accent} /> : null}
            {comments && comments.length === 0 ? <Muted small>Sem comentários.</Muted> : null}
            {comments?.map((c) => (
              <View key={c.id} style={styles.comment}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={{ color: colors.text, fontWeight: "700", fontSize: 13 }}>{c.user.name}</Text>
                  {user && (user.id === c.user_id || user.is_admin) ? <Button variant="danger" title="Excluir" onPress={() => removeComment(c.id)} /> : null}
                </View>
                <Text style={{ color: colors.text }}>{c.text}</Text>
              </View>
            ))}
            {user ? (
              <View>
                <Field placeholder="Escreva um comentário" value={text} onChangeText={setText} maxLength={2000} returnKeyType="send" onSubmitEditing={sendComment} />
                <ErrorText>{error}</ErrorText>
                <Button variant="ghost" title="Comentar" onPress={sendComment} loading={sending} style={{ marginTop: 10 }} />
              </View>
            ) : (
              <Muted small><LinkText onPress={() => nav.navigate("Login")}>Entre</LinkText> para comentar.</Muted>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stub: { flexDirection: "row", gap: 14, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 12 },
  date: { width: 50, alignItems: "center", paddingTop: 2 },
  day: { color: colors.accent, fontFamily: serif, fontSize: 28, lineHeight: 32 },
  month: { color: colors.muted, fontSize: 11, textAlign: "center" },
  body: { color: colors.text, fontSize: 15, lineHeight: 22, marginTop: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginLeft: -8, marginTop: 4 },
  comments: { marginTop: 6, paddingTop: 10, borderTopColor: colors.line, borderTopWidth: 1 },
  comment: { backgroundColor: colors.surface2, borderRadius: 12, padding: 10, marginBottom: 8 },
});
