import { pool } from "../db";
import { ReviewRow, ReviewFilters, ReviewUpdate } from "./reviews.entity";
import type { ReviewStatisticsTotals } from "./reviews.statistics";

// to_char evita que o driver converta a data para Date (e mude o dia por causa do fuso horário)
const SELECT_REVIEW = `
    SELECT r.id, r.user_id, r.movie_id, r.rating, r.text,
           to_char(r.watched_date, 'YYYY-MM-DD') AS watched_date,
           r.created_at, r.updated_at,
           u.name AS user_name,
           m.title AS movie_title,
           m.poster_url AS movie_poster_url,
           (SELECT COUNT(*)::int FROM comments c WHERE c.review_id = r.id) AS comments_count
    FROM reviews r
    JOIN users u ON u.id = r.user_id
    JOIN movies m ON m.id = r.movie_id`;

export async function findAll(filters: ReviewFilters) {
    const where: string[] = [];
    const values: unknown[] = [];

    if (filters.movieId !== undefined) {
        values.push(filters.movieId);
        where.push(`r.movie_id = $${values.length}`);
    }

    if (filters.userId !== undefined) {
        values.push(filters.userId);
        where.push(`r.user_id = $${values.length}`);
    }

    values.push(filters.limit, filters.offset);

    const result = await pool.query(
        `${SELECT_REVIEW}
         ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY r.watched_date DESC NULLS LAST, r.id DESC
         LIMIT $${values.length - 1} OFFSET $${values.length}`,
        values
    );

    return result.rows as ReviewRow[];
}

export async function findById(id: number) {
    const result = await pool.query(`${SELECT_REVIEW} WHERE r.id = $1`, [id]);

    return (result.rows[0] as ReviewRow | undefined) ?? null;
}

/** Agrega o diário inteiro, sem o limite de paginação da listagem. */
export async function getStatistics(userId: number) {
    const result = await pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(DISTINCT movie_id)::int AS movies_count,
                COUNT(rating)::int AS rated_count,
                COALESCE(SUM(rating), 0)::int AS rating_sum,
                COUNT(*) FILTER (WHERE rating >= 4)::int AS positive_count
         FROM reviews WHERE user_id = $1`,
        [userId]
    );

    return result.rows[0] as ReviewStatisticsTotals;
}

export async function create(
    userId: number,
    movieId: number,
    rating: number,
    text: string | null,
    watchedDate: string | null
) {
    // Sem data informada, considera que o filme foi assistido hoje
    const result = await pool.query(
        `INSERT INTO reviews (user_id, movie_id, rating, text, watched_date)
         VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE))
         RETURNING id`,
        [userId, movieId, rating, text, watchedDate]
    );

    return result.rows[0].id as number;
}

const UPDATABLE_COLUMNS: (keyof ReviewUpdate)[] = ["rating", "text", "watched_date"];

export async function update(id: number, fields: ReviewUpdate) {
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const column of UPDATABLE_COLUMNS) {
        if (fields[column] !== undefined) {
            values.push(fields[column]);
            sets.push(`${column} = $${values.length}`);
        }
    }

    values.push(id);

    const result = await pool.query(
        `UPDATE reviews SET ${sets.join(", ")}${sets.length ? ", " : ""}updated_at = NOW()
         WHERE id = $${values.length}`,
        values
    );

    return (result.rowCount ?? 0) > 0;
}

export async function remove(id: number) {
    const result = await pool.query("DELETE FROM reviews WHERE id = $1", [id]);

    return (result.rowCount ?? 0) > 0;
}
