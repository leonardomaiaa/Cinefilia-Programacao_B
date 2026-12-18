import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/auth";
import { ToastProvider } from "./src/toast";
import type { RootStackParamList, TabParamList } from "./src/navigation";
import { colors, serif } from "./src/theme";
import AccountScreen from "./src/screens/AccountScreen";
import AuthScreen from "./src/screens/AuthScreen";
import DiaryScreen from "./src/screens/DiaryScreen";
import HomeScreen from "./src/screens/HomeScreen";
import ListScreen from "./src/screens/ListScreen";
import ListsScreen from "./src/screens/ListsScreen";
import MovieScreen from "./src/screens/MovieScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.line, primary: colors.accent },
};

const headerOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: serif, fontSize: 20 },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
} as const;

const icon = (glyph: string) => ({ color }: { color: string }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

function Tabs() {
  const { user } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={{
        ...headerOptions,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: "Filmes", headerTitle: "◉  Cinefilia", tabBarIcon: icon("◉") }} />
      <Tab.Screen name="Diary" component={DiaryScreen} options={{ title: "Meu diário", tabBarLabel: "Diário", tabBarIcon: icon("▤") }} />
      <Tab.Screen name="Lists" component={ListsScreen} options={{ title: "Listas", tabBarIcon: icon("☰") }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: user ? "Conta" : "Entrar", tabBarLabel: user ? "Conta" : "Entrar", tabBarIcon: icon("●") }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready } = useAuth();
  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.accent} size="large" /></View>;
  }
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={headerOptions}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Movie" component={MovieScreen} options={{ title: "Filme" }} />
        <Stack.Screen name="List" component={ListScreen} options={{ title: "Lista" }} />
        <Stack.Screen name="Login" component={AuthScreen} options={{ title: "Entrar" }} />
        <Stack.Screen name="Register" component={AuthScreen} options={{ title: "Criar conta" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <StatusBar style="light" />
          <Root />
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
