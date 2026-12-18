import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api } from "../api";
import { Button, H1, Muted, Screen, Select } from "../components/ui";
import type { RootStackParamList } from "../navigation";
import { colors } from "../theme";
import { useToast } from "../toast";
import type { ListWithItems, Movie } from "../types";
import { useLoad } from "../useLoad";

type Props = NativeStackScreenProps<RootStackParamList, "List">;

export default function ListScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const toast = useToast();
  const load = useLoad(useCallback(async () => {
    const [list, movies] = await Promise.all([api<ListWithItems>(`/lists/${id}`), api<Movie[]>("/movies")]);
    return { list, movies };
  }, [id]));
  const [movieId, setMovieId] = useState("");
  const [busy, setBusy] = useState(false);

  const data = load.data;
  const free = data ? data.movies.filter((m) => !data.list.items.some((i) => i.movie_id === m.id)) : [];

  // mantém a escolha do filme válida quando a lista muda
  useEffect(() => {
    if (!free.some((m) => String(m.id) === movieId)) setMovieId(free[0] ? String(free[0].id) : "");
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  async function add() {
    if (!movieId) return;
    setBusy(true);
    try { await api(`/lists/${id}/items`, { method: "POST", body: { movie_id: Number(movieId) } }); toast("Filme adicionado"); load.reload(); }
    catch (e) { toast(e instanceof Error ? e.message : "Erro ao adicionar"); }
    finally { setBusy(false); }
  }

  async function removeItem(itemId: number) {
    try { await api(`/lists/${id}/items/${itemId}`, { method: "DELETE" }); toast("Filme removido da lista"); load.reload(); }
    catch (e) { toast(e instanceof Error ? e.message : "Erro ao remover"); }
  }

  function removeList() {
    Alert.alert("Excluir esta lista?", undefined, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir", style: "destructive", onPress: async () => {
          try { await api(`/lists/${id}`, { method: "DELETE" }); toast("Lista excluída"); navigation.goBack(); }
          catch (e) { toast(e instanceof Error ? e.message : "Erro ao excluir"); }
        },
      },
    ]);
  }

  return (
    <Screen load={load}>
      {data ? (
        <>
          <H1>{data.list.name}</H1>
          {data.list.description ? <Muted>{data.list.description}</Muted> : null}

          <View style={{ marginTop: 16 }}>
            {data.list.items.length ? data.list.items.map((i) => (
              <View key={i.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomColor: colors.line, borderBottomWidth: 1 }}>
                <Pressable style={{ flex: 1, paddingVertical: 6 }} onPress={() => navigation.navigate("Movie", { id: i.movie_id })} accessibilityRole="link">
                  <Text style={{ color: colors.text, fontSize: 16 }}>
                    {i.position}. {i.movie.title} <Text style={{ color: colors.muted }}>({i.movie.release_year ?? ""})</Text>
                  </Text>
                </Pressable>
                <Button variant="link" title="Remover" onPress={() => removeItem(i.id)} />
              </View>
            )) : <Muted>Lista vazia.</Muted>}
          </View>

          {free.length ? (
            <View style={{ marginTop: 20, gap: 8 }}>
              <Select label="Filme" value={movieId} onChange={setMovieId} options={free.map((m) => ({ value: String(m.id), label: m.title }))} />
              <Button variant="ghost" title="Adicionar filme" onPress={add} loading={busy} />
            </View>
          ) : null}

          <Button variant="danger" title="Excluir lista" onPress={removeList} style={{ marginTop: 24, alignSelf: "flex-start" }} />
        </>
      ) : null}
    </Screen>
  );
}
