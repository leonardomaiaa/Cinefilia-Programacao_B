export interface ReviewStatisticsTotals {
    total: number;
    movies_count: number;
    rated_count: number;
    rating_sum: number;
    positive_count: number;
}

/** Notas ausentes não entram na média nem no percentual de positivas. */
export function calculateStatistics(totals: ReviewStatisticsTotals) {
    const { total, movies_count, rated_count, rating_sum, positive_count } = totals;
    const round = (value: number) => Number(value.toFixed(2));

    return {
        total,
        moviesCount: movies_count,
        average: rated_count ? round(rating_sum / rated_count) : null,
        positivePercentage: rated_count ? round((positive_count / rated_count) * 100) : null,
    };
}
