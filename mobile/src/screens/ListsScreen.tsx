import React, { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { AuthRequired } from "../components/AuthRequired";
import { Button, Card, ErrorText, Field, H1, Muted, Screen } from "../components/ui";
import { useRootNav } from "../navigation";
import { colors } from "../theme";
import { useToast } from "../toast";
import type { MovieList } from "../types";
import { useLoad } from "../useLoad";

export default function ListsScreen() {
  const { user } = useAuth();
  if (!user) return <Screen><AuthRequired message="Faça login para criar e ver as suas listas de filmes." /></Screen>;
  return <Lists userId={user.id} />;
}

function Lists({ userId }: { userId: number }) {
  const nav = useRootNav();
  const toast = useToast();
  const load = useLoad(useCallback(() => api<MovieList[]>("/lists"), [userId]));
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!name.trim()) return setError("Informe o nome da lista");
    setError(""); setBusy(true);
    try {
      await api("/lists", { method: "POST", body: { name: name.trim(), description } });
      toast("Lista criada");
      setName(""); setDescription("");
      load.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao criar a lista");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen load={load}>
      {load.data ? (
        <>
          <H1>Minhas listas</H1>
          <Card style={{ marginTop: 14, marginBottom: 16 }}>
            <Field label="Nome da lista" value={name} onChangeText={setName} placeholder="Quero assistir" />
            <Field label="Descrição (opcional)" value={description} onChangeText={setDescription} />
            <ErrorText>{error}</ErrorText>
            <Button title="Criar lista" onPress={create} loading={busy} />
          </Card>

          {load.data.length ? load.data.map((l) => (
            <Pressable key={l.id} onPress={() => nav.navigate("List", { id: l.id })} accessibilityRole="button"
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16, borderBottomColor: colors.line, borderBottomWidth: 1 }}>
              <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16, flex: 1 }}>{l.name}</Text>
              <Muted small>{l.items_count} filme(s)  ›</Muted>
            </Pressable>
          )) : <Muted>Você ainda não tem listas.</Muted>}
        </>
      ) : null}
    </Screen>
  );
}
