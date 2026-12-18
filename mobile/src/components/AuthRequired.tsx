import React from "react";
import { View } from "react-native";
import { useRootNav } from "../navigation";
import { Button, H1, Muted } from "./ui";

/** O web redireciona para o login; no app mostramos um convite na própria aba. */
export function AuthRequired({ message }: { message: string }) {
  const nav = useRootNav();
  return (
    <View>
      <H1>Entre para continuar</H1>
      <Muted>{message}</Muted>
      <Button title="Entrar" onPress={() => nav.navigate("Login")} />
      <Button title="Criar conta" variant="ghost" onPress={() => nav.navigate("Register")} style={{ marginTop: 10 }} />
    </View>
  );
}
