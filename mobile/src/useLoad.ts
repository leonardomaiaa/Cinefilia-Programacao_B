import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";

/**
 * Carrega dados toda vez que a tela ganha foco (como o web, que recarrega a cada rota).
 * `fn` precisa ser estável (useCallback), senão recarrega a cada render.
 * Respostas antigas são descartadas se uma nova carga já começou.
 */
export function useLoad<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const seq = useRef(0);
  const loaded = useRef(false);

  const run = useCallback(async (pullToRefresh = false) => {
    const mine = ++seq.current;
    if (pullToRefresh) setRefreshing(true);
    else if (!loaded.current) setLoading(true);
    try {
      const result = await fn();
      if (mine !== seq.current) return;
      setData(result);
      setError(null);
      loaded.current = true;
    } catch (e) {
      if (mine !== seq.current) return;
      setError(e instanceof Error ? e.message : "Erro inesperado");
    } finally {
      if (mine === seq.current) { setLoading(false); setRefreshing(false); }
    }
  }, [fn]);

  useFocusEffect(useCallback(() => { void run(); }, [run]));

  return { data, error, loading, refreshing, reload: () => run(false), refresh: () => run(true) };
}
