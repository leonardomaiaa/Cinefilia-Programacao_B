import { pool } from "../db";
import { CommentRow } from "./comments.entity";

const SELECT_COMMENT = `
    SELECT c.id, c.review_id, c.user_id, u.name AS user_name, c.text, c.created_at, c.updated_at
    FROM comments c
    JOIN users u ON u.id = c.user_id`;

export async function findByReview(reviewId: number, limit: number, offset: number) {
    const result = await pool.query(
        `${SELECT_COMMENT}
         WHERE c.review_id = $1
         ORDER BY c.created_at ASC, c.id ASC
         LIMIT $2 OFFSET $3`,
        [reviewId, limit, offset]
    );

    return result.rows as CommentRow[];
}

export async function findById(id: number) {
    const result = await pool.query(`${SELECT_COMMENT} WHERE c.id = $1`, [id]);

    return (result.rows[0] as CommentRow | undefined) ?? null;
}

export async function create(reviewId: number, userId: number, text: string) {
    const result = await pool.query(
        `INSERT INTO comments (review_id, user_id, text)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [reviewId, userId, text]
    );

    return result.rows[0].id as number;
}

export async function update(id: number, text: string) {
    const result = await pool.query(
        "UPDATE comments SET text = $1, updated_at = NOW() WHERE id = $2",
        [text, id]
    );

    return (result.rowCount ?? 0) > 0;
}

export async function remove(id: number) {
    const result = await pool.query("DELETE FROM comments WHERE id = $1", [id]);

    return (result.rowCount ?? 0) > 0;
}
