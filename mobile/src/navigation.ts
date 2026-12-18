import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { NavigatorScreenParams } from "@react-navigation/native";

export type TabParamList = {
  Home: undefined;
  Diary: undefined;
  Lists: undefined;
  Account: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Movie: { id: number };
  List: { id: number };
  Login: undefined;
  Register: undefined;
};

export type RootNav = NativeStackNavigationProp<RootStackParamList>;
/** Navegação para as telas da pilha principal (filme, lista, login...), de qualquer aba. */
export const useRootNav = () => useNavigation<RootNav>();
