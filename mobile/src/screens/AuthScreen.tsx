import React, { useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../auth";
import { Button, Card, ErrorText, Field, H1, LinkText, Muted, Screen } from "../components/ui";
import type { RootStackParamList } from "../navigation";
import { useToast } from "../toast";

type Props = NativeStackScreenProps<RootStackParamList, "Login" | "Register">;

export default function AuthScreen({ route, navigation }: Props) {
  const reg = route.name === "Register";
  const { signIn, register } = useAuth();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (reg && !name.trim()) return setError("Informe seu nome");
    if (!email.trim()) return setError("Informe o e-mail");
    if (!password) return setError("Informe a senha");
    if (reg && password.length < 8) return setError("A senha deve ter pelo menos 8 caracteres");
    setError(""); setBusy(true);
    try {
      if (reg) await register(name.trim(), email.trim(), password);
      else await signIn(email.trim(), password);
      toast(reg ? "Conta criada!" : "Bem-vindo de volta!");
      navigation.navigate("Tabs", { screen: "Home" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao entrar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <H1>{reg ? "Criar conta" : "Entrar"}</H1>
      <Card style={{ marginTop: 14, marginBottom: 16 }}>
        {reg ? <Field label="Nome" value={name} onChangeText={setName} autoComplete="name" textContentType="name" /> : null}
        <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
        <Field
          label={reg ? "Senha (mínimo de 8 caracteres)" : "Senha"} value={password} onChangeText={setPassword} secureTextEntry
          autoCapitalize="none" autoComplete={reg ? "new-password" : "current-password"} textContentType={reg ? "newPassword" : "password"}
          returnKeyType="go" onSubmitEditing={submit}
        />
        <ErrorText>{error}</ErrorText>
        <Button title={reg ? "Criar conta" : "Entrar"} onPress={submit} loading={busy} />
      </Card>
      {reg
        ? <Muted>Já tem conta? <LinkText onPress={() => navigation.replace("Login")}>Entrar</LinkText></Muted>
        : <Muted>Novo por aqui? <LinkText onPress={() => navigation.replace("Register")}>Criar conta</LinkText></Muted>}
    </Screen>
  );
}
