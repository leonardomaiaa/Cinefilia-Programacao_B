import React, { useCallback, useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { ReviewCard } from "../components/ReviewCard";
import { Button, Card, ErrorText, Field, H2, Muted, Poster, Screen, H1 } from "../components/ui";
import { useRootNav } from "../navigation";
import { colors } from "../theme";
import { useToast } from "../toast";
import type { Movie, Review } from "../types";
import { useLoad } from "../useLoad";

export default function HomeScreen() {
  const { user } = useAuth();
  const nav = useRootNav();
  const { width } = useWindowDimensions();
  const load = useLoad(useCallback(async () => {
    const [movies, reviews] = await Promise.all([api<Movie[]>("/movies"), api<Review[]>("/reviews?limit=8")]);
    return { movies, reviews };
  }, []));

  const columns = width >= 900 ? 5 : width >= 700 ? 4 : width >= 480 ? 3 : 2;
  const gap = 14;
  const inner = Math.min(width, 720) - 40;
  const cardWidth = (inner - gap * (columns - 1)) / columns;

  return (
    <Screen load={load}>
      {load.data ? (
        <>
          <H1>Seu diário de cinema</H1>
          <Muted>Registre o que assistiu, dê uma nota e guarde o que sentiu.</Muted>

          {user?.is_admin ? <NewMovie onCreated={load.reload} /> : null}

          <H2>Filmes</H2>
          {load.data.movies.length ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap }}>
              {load.data.movies.map((m) => (
                <Pressable key={m.id} style={{ width: cardWidth }} onPress={() => nav.navigate("Movie", { id: m.id })} accessibilityRole="button" accessibilityLabel={`${m.title}, ${m.release_year ?? ""}`}>
                  <Poster movie={m} />
                  <Text style={{ color: colors.text, fontWeight: "700", marginTop: 8 }} numberOfLines={2}>{m.title}</Text>
                  <Muted small>{m.release_year ?? ""}</Muted>
                </Pressable>
              ))}
            </View>
          ) : <Muted>Nenhum filme cadastrado ainda.</Muted>}

          <H2>Últimas avaliações</H2>
          {load.data.reviews.length
            ? load.data.reviews.map((r) => <ReviewCard key={r.id} review={r} showMovie onChanged={load.reload} />)
            : <Muted>Ainda não há avaliações.</Muted>}
        </>
      ) : null}
    </Screen>
  );
}

/** Cadastro de filme (somente administrador). */
function NewMovie({ onCreated }: { onCreated(): void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [tmdb, setTmdb] = useState("");
  const [title, setTitle] = useState("");
  const [year, setYear] = useState("");
  const [poster, setPoster] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    const tmdb_id = Number(tmdb), release_year = Number(year);
    if (!Number.isInteger(tmdb_id) || tmdb_id < 1) return setError("Informe o ID do TMDB (número inteiro)");
    if (!title.trim()) return setError("Informe o título");
    if (!Number.isInteger(release_year) || release_year < 1800) return setError("Informe o ano de lançamento");
    setError(""); setBusy(true);
    try {
      await api("/movies", { method: "POST", body: { tmdb_id, title: title.trim(), release_year, poster_url: poster.trim() || null } });
      toast("Filme cadastrado");
      setTmdb(""); setTitle(""); setYear(""); setPoster(""); setOpen(false);
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao cadastrar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={{ marginTop: 22 }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>{open ? "▾" : "▸"}  Cadastrar filme</Text>
      </Pressable>
      {open ? (
        <View>
          <Field label="ID no TMDB" value={tmdb} onChangeText={setTmdb} keyboardType="number-pad" />
          <Field label="Título" value={title} onChangeText={setTitle} />
          <Field label="Ano de lançamento" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} />
          <Field label="Link do pôster (opcional)" value={poster} onChangeText={setPoster} keyboardType="url" autoCapitalize="none" autoCorrect={false} />
          <ErrorText>{error}</ErrorText>
          <Button title="Cadastrar filme" onPress={submit} loading={busy} />
        </View>
      ) : null}
    </Card>
  );
}
