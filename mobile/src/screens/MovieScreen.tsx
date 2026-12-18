import React, { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api } from "../api";
import { useAuth } from "../auth";
import { ReviewCard } from "../components/ReviewCard";
import { Button, Card, DateField, ErrorText, Field, H2, H1, LinkText, Muted, Poster, Screen, Select, StarPicker } from "../components/ui";
import { fmtNum, toISO } from "../format";
import type { RootStackParamList } from "../navigation";
import { colors } from "../theme";
import { useToast } from "../toast";
import type { Movie, MovieList, Review } from "../types";
import { useLoad } from "../useLoad";

type Props = NativeStackScreenProps<RootStackParamList, "Movie">;

const MAX_POSTER = 5 * 1024 * 1024;
const POSTER_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function MovieScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const { user } = useAuth();
  const toast = useToast();
  const load = useLoad(useCallback(async () => {
    const [movie, reviews, lists] = await Promise.all([
      api<Movie>(`/movies/${id}`),
      api<Review[]>(`/reviews?movie_id=${id}`),
      user ? api<MovieList[]>("/lists") : Promise.resolve([] as MovieList[]),
    ]);
    return { movie, reviews, lists };
  }, [id, user?.id]));

  const data = load.data;

  async function removeMovie() {
    Alert.alert("Excluir este filme e suas avaliações?", undefined, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir", style: "destructive", onPress: async () => {
          try { await api(`/movies/${id}`, { method: "DELETE" }); toast("Filme excluído"); navigation.goBack(); }
          catch (e) { toast(e instanceof Error ? e.message : "Erro ao excluir"); }
        },
      },
    ]);
  }

  async function removePoster() {
    try { await api(`/movies/${id}/poster`, { method: "DELETE" }); toast("Pôster removido"); load.reload(); }
    catch (e) { toast(e instanceof Error ? e.message : "Erro ao remover o pôster"); }
  }

  const avg = data && data.reviews.length
    ? data.reviews.reduce((s, r) => s + (r.rating ?? 0), 0) / data.reviews.length
    : null;

  return (
    <Screen load={load}>
      {data ? (
        <>
          <View style={{ flexDirection: "row", gap: 18 }}>
            <Poster movie={data.movie} style={{ width: 130 }} />
            <View style={{ flex: 1 }}>
              <H1 style={{ fontSize: 26, lineHeight: 30 }}>{data.movie.title}</H1>
              <Muted>
                {data.movie.release_year ?? ""}
                {avg !== null ? <Text>{" · nota média "}<Text style={{ color: colors.gold }}>{fmtNum(Number(avg.toFixed(1)))}★</Text>{` (${data.reviews.length})`}</Text> : null}
              </Muted>
              {user && data.lists.length ? <AddToList movieId={data.movie.id} lists={data.lists} /> : null}
            </View>
          </View>

          {user?.is_admin ? (
            <Card style={{ marginTop: 18 }}>
              <H2Inline>Administração</H2Inline>
              <PosterUpload movieId={data.movie.id} onDone={load.reload} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginLeft: -8, marginTop: 8 }}>
                {data.movie.poster_url ? <Button variant="link" title="Remover pôster" onPress={removePoster} /> : null}
                <Button variant="danger" title="Excluir filme" onPress={removeMovie} />
              </View>
            </Card>
          ) : null}

          <H2>Minha avaliação</H2>
          {user ? <ReviewForm movieId={data.movie.id} onSaved={load.reload} /> : (
            <Muted><LinkText onPress={() => navigation.navigate("Login")}>Entre</LinkText> para avaliar este filme.</Muted>
          )}

          <H2>Avaliações</H2>
          {data.reviews.length
            ? data.reviews.map((r) => <ReviewCard key={r.id} review={r} onChanged={load.reload} />)
            : <Muted>Seja a primeira pessoa a avaliar.</Muted>}
        </>
      ) : null}
    </Screen>
  );
}

const H2Inline = ({ children }: { children: React.ReactNode }) => <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16, marginBottom: 10 }}>{children}</Text>;

function AddToList({ movieId, lists }: { movieId: number; lists: MovieList[] }) {
  const toast = useToast();
  const [listId, setListId] = useState(String(lists[0].id));
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    try { await api(`/lists/${listId}/items`, { method: "POST", body: { movie_id: movieId } }); toast("Adicionado à lista"); }
    catch (e) { toast(e instanceof Error ? e.message : "Erro ao adicionar"); }
    finally { setBusy(false); }
  }

  return (
    <View style={{ marginTop: 12, gap: 8 }}>
      <Select label="Lista" value={listId} onChange={setListId} options={lists.map((l) => ({ value: String(l.id), label: l.name }))} />
      <Button variant="ghost" title="Adicionar à lista" onPress={add} loading={busy} />
    </View>
  );
}

/** Envio de pôster (somente administrador): JPEG, PNG ou WebP de até 5 MB. */
function PosterUpload({ movieId, onDone }: { movieId: number; onDone(): void }) {
  const toast = useToast();
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function pick() {
    setError("");
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    if (!res.canceled) setAsset(res.assets[0]);
  }

  async function send() {
    if (!asset) return setError("Escolha uma imagem");
    const ext = asset.uri.split("?")[0].split(".").pop()?.toLowerCase();
    const type = asset.mimeType ?? (ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg");
    if (!POSTER_TYPES.includes(type)) return setError("Use uma imagem JPEG, PNG ou WebP");
    if (asset.fileSize && asset.fileSize > MAX_POSTER) return setError("A imagem deve ter no máximo 5 MB");

    const name = asset.fileName ?? `poster.${type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg"}`;
    const form = new FormData();
    // No React Native, arquivos entram no FormData como { uri, name, type }
    form.append("poster", { uri: asset.uri, name, type } as unknown as Blob);

    setError(""); setBusy(true);
    try {
      await api(`/movies/${movieId}/poster`, { method: "PUT", body: form });
      toast("Pôster atualizado");
      setAsset(null);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao enviar o pôster");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <Button variant="ghost" title={asset ? "Trocar imagem" : "Escolher imagem do pôster"} onPress={pick} />
      {asset ? <Muted small style={{ marginTop: 8 }}>{asset.fileName ?? "Imagem selecionada"}</Muted> : null}
      <ErrorText>{error}</ErrorText>
      {asset ? <Button title="Enviar pôster" onPress={send} loading={busy} style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

function ReviewForm({ movieId, onSaved }: { movieId: number; onSaved(): void }) {
  const toast = useToast();
  const today = toISO(new Date());
  const [rating, setRating] = useState(0);
  const [date, setDate] = useState(today);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!rating) return setError("Escolha uma nota de 1 a 5 estrelas");
    setError(""); setBusy(true);
    try {
      await api("/reviews", { method: "POST", body: { movie_id: movieId, rating, text, watched_date: date || undefined } });
      toast("Avaliação salva");
      setRating(0); setText(""); setDate(today);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <StarPicker value={rating} onChange={setRating} />
      <DateField label="Assisti em" value={date} onChange={setDate} max={today} />
      <Field label="Resenha" value={text} onChangeText={setText} multiline placeholder="O que você achou?" />
      <ErrorText>{error}</ErrorText>
      <Button title="Salvar avaliação" onPress={submit} loading={busy} />
    </Card>
  );
}
