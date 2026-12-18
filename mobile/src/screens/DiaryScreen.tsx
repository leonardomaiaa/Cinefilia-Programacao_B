import React, { useCallback } from "react";
import { Text, View } from "react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { AuthRequired } from "../components/AuthRequired";
import { ReviewCard } from "../components/ReviewCard";
import { Bar, Card, H1, H2, H3, LinkText, Muted, Screen, Stars } from "../components/ui";
import { fmtNum, monthLong, monthShort } from "../format";
import { useRootNav } from "../navigation";
import { colors, serif } from "../theme";
import type { Review, UserStats } from "../types";
import { useLoad } from "../useLoad";

const TREND = { subindo: "subindo", caindo: "caindo", "estável": "estável", insuficiente: "poucos dados" } as const;

export default function DiaryScreen() {
  const { user } = useAuth();
  if (!user) return <Screen><AuthRequired message="Faça login para ver o seu diário de filmes." /></Screen>;
  return <Diary userId={user.id} name={user.name} />;
}

function Diary({ userId, name }: { userId: number; name: string }) {
  const nav = useRootNav();
  const load = useLoad(useCallback(async () => {
    const [reviews, stats] = await Promise.all([
      api<Review[]>(`/reviews?user_id=${userId}&limit=100`),
      api<UserStats>(`/users/${userId}/stats`),
    ]);
    return { reviews, stats };
  }, [userId]));

  const d = load.data;
  let groups: Record<string, Review[]> = {};
  if (d) for (const r of d.reviews) (groups[(r.watched_date || "").slice(0, 7)] ||= []).push(r);

  return (
    <Screen load={load}>
      {d ? (
        <>
          <H1>Diário de {name}</H1>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
            <Stat value={String(d.stats.total_reviews)} label="filmes assistidos" />
            <Stat value={d.stats.average_rating !== null ? fmtNum(d.stats.average_rating) : "–"} label="nota média" />
            <Stat value={TREND[d.stats.rating_trend]} label="tendência das notas" small />
          </View>
          <Muted small style={{ marginTop: 8 }}>Tendência: média dos 3 últimos filmes comparada à dos anteriores (precisa de 4 avaliações).</Muted>

          {d.stats.favorite_movie ? (
            <Text style={{ color: colors.text, marginTop: 16 }}>
              Favorito:{" "}
              <Text style={{ fontWeight: "700" }} onPress={() => nav.navigate("Movie", { id: d.stats.favorite_movie!.id })} accessibilityRole="link">{d.stats.favorite_movie.title}</Text>
              {"  "}<Stars rating={d.stats.favorite_movie.rating} />
            </Text>
          ) : null}

          {d.stats.total_reviews ? (
            <View style={{ gap: 12, marginTop: 18 }}>
              <Card>
                <H3>Notas que você deu</H3>
                {(["5", "4", "3", "2", "1"] as const).map((n) => (
                  <Bar key={n} label={`${n}★`} n={d.stats.rating_distribution[n]} max={Math.max(1, ...Object.values(d.stats.rating_distribution))} />
                ))}
              </Card>
              <Card>
                <H3>Filmes por mês</H3>
                {d.stats.reviews_per_month.map((m) => (
                  <Bar key={m.month} label={monthShort(m.month)} n={m.count} max={Math.max(1, ...d.stats.reviews_per_month.map((x) => x.count))} />
                ))}
              </Card>
            </View>
          ) : null}

          {d.reviews.length ? (
            Object.keys(groups).sort().reverse().map((k) => (
              <View key={k || "sem-data"}>
                <H2>{k ? monthLong(k) : "Sem data"}</H2>
                {groups[k].map((r) => <ReviewCard key={r.id} review={r} showMovie onChanged={load.reload} />)}
              </View>
            ))
          ) : (
            <Muted style={{ marginTop: 20 }}>
              Seu diário está vazio. <LinkText onPress={() => nav.navigate("Tabs", { screen: "Home" })}>Escolha um filme</LinkText> para fazer o primeiro registro.
            </Muted>
          )}
        </>
      ) : null}
    </Screen>
  );
}

function Stat({ value, label, small }: { value: string; label: string; small?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 16, padding: 12, justifyContent: "space-between" }}>
      <Text style={{ color: colors.accent, fontFamily: serif, fontSize: small ? 20 : 30, lineHeight: 34 }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{label}</Text>
    </View>
  );
}
