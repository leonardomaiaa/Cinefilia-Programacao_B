import React from "react";
import { Text } from "react-native";
import { useAuth } from "../auth";
import { Button, Card, H1, Muted, Screen } from "../components/ui";
import { useRootNav } from "../navigation";
import { colors } from "../theme";

export default function AccountScreen() {
  const { user, signOut } = useAuth();
  const nav = useRootNav();

  if (!user) {
    return (
      <Screen>
        <H1>Sua conta</H1>
        <Muted>Entre ou crie uma conta para avaliar filmes, montar seu diário e criar listas.</Muted>
        <Button title="Entrar" onPress={() => nav.navigate("Login")} />
        <Button title="Criar conta" variant="ghost" onPress={() => nav.navigate("Register")} style={{ marginTop: 10 }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <H1>{user.name}</H1>
      <Card style={{ marginTop: 10 }}>
        <Text style={{ color: colors.text, fontSize: 16 }}>{user.email}</Text>
        <Muted small style={{ marginTop: 4 }}>{user.is_admin ? "Administrador" : "Usuário"}</Muted>
      </Card>
      <Button title="Sair" variant="ghost" onPress={() => { void signOut(); }} style={{ marginTop: 18 }} />
    </Screen>
  );
}
