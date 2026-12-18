/** Uma avaliação do usuário, já com o título do filme (entrada do cálculo de estatísticas). */
export interface StatsReview {
    movie_id: number;
    movie_title: string;
    rating: number | null;
    watched_date: string | null; // YYYY-MM-DD
}

export type RatingTrend = "subindo" | "caindo" | "estável" | "insuficiente";

export interface UserStats {
    total_reviews: number;
    average_rating: number | null;
    rating_distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
    favorite_movie: { id: number; title: string; rating: number } | null;
    reviews_per_month: { month: string; count: number }[];
    rating_trend: RatingTrend;
}

const TREND_WINDOW = 3;       // quantos filmes mais recentes entram na comparação
const TREND_THRESHOLD = 0.3;  // diferença mínima de média para dizer que subiu/caiu

const avg = (ns: number[]) => ns.reduce((s, n) => s + n, 0) / ns.length;
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Calcula o perfil do usuário a partir das avaliações dele:
 * média, distribuição das notas, filme favorito, avaliações por mês e tendência.
 * Função pura (sem banco), para poder ser testada isoladamente.
 */
export function computeStats(reviews: StatsReview[]): UserStats {
    const rated = reviews.filter((r): r is StatsReview & { rating: number } => r.rating !== null);

    const distribution = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
    for (const r of rated) distribution[String(r.rating) as keyof typeof distribution]++;

    // Mais recente primeiro (sem data vai para o fim); desempate pelo id do filme
    const recentFirst = [...rated].sort((a, b) => (b.watched_date ?? "").localeCompare(a.watched_date ?? "") || b.movie_id - a.movie_id);

    // Favorito: maior nota; em caso de empate, o assistido mais recentemente
    const fav = recentFirst.reduce<(typeof rated)[number] | null>((best, r) => (!best || r.rating > best.rating ? r : best), null);

    const perMonth = new Map<string, number>();
    for (const r of reviews) {
        if (!r.watched_date) continue;
        const month = r.watched_date.slice(0, 7);
        perMonth.set(month, (perMonth.get(month) ?? 0) + 1);
    }

    // Tendência: média dos últimos N filmes contra a média de todos os anteriores
    let trend: RatingTrend = "insuficiente";
    if (recentFirst.length > TREND_WINDOW) {
        const diff = avg(recentFirst.slice(0, TREND_WINDOW).map((r) => r.rating)) - avg(recentFirst.slice(TREND_WINDOW).map((r) => r.rating));
        trend = diff > TREND_THRESHOLD ? "subindo" : diff < -TREND_THRESHOLD ? "caindo" : "estável";
    }

    return {
        total_reviews: reviews.length,
        average_rating: rated.length ? round2(avg(rated.map((r) => r.rating))) : null,
        rating_distribution: distribution,
        favorite_movie: fav ? { id: fav.movie_id, title: fav.movie_title, rating: fav.rating } : null,
        reviews_per_month: [...perMonth].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })),
        rating_trend: trend,
    };
}
