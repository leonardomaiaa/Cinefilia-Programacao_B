import { pool } from "../db";
import { User, UserWithPassword, AuthUser, UserUpdate } from "./users.entity";
import { StatsReview } from "./stats";

const PUBLIC_COLUMNS = "id, name, email, is_admin, created_at, updated_at";

export async function findAll(limit: number, offset: number) {
    const result = await pool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY id LIMIT $1 OFFSET $2`,
        [limit, offset]
    );

    return result.rows as User[];
}

export async function findById(id: number) {
    const result = await pool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
        [id]
    );

    return (result.rows[0] as User | undefined) ?? null;
}

export async function findAuthById(id: number) {
    const result = await pool.query(
        "SELECT id, email, is_admin FROM users WHERE id = $1",
        [id]
    );

    return (result.rows[0] as AuthUser | undefined) ?? null;
}

/** Inclui password_hash: usar apenas para login e troca de senha. */
export async function findByEmail(email: string) {
    const result = await pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );

    return (result.rows[0] as UserWithPassword | undefined) ?? null;
}

/** Inclui password_hash: usar apenas para conferir a senha atual. */
export async function findWithPasswordById(id: number) {
    const result = await pool.query(
        "SELECT * FROM users WHERE id = $1",
        [id]
    );

    return (result.rows[0] as UserWithPassword | undefined) ?? null;
}

export async function create(
    name: string,
    email: string,
    passwordHash: string,
    isAdmin = false
) {
    const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, is_admin)
         VALUES ($1, $2, $3, $4)
         RETURNING ${PUBLIC_COLUMNS}`,
        [name, email, passwordHash, isAdmin]
    );

    return result.rows[0] as User;
}

// Apenas estas colunas podem ser alteradas por update()
const UPDATABLE_COLUMNS: (keyof UserUpdate)[] = ["name", "email", "password_hash", "is_admin"];

export async function update(id: number, fields: UserUpdate) {
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const column of UPDATABLE_COLUMNS) {
        if (fields[column] !== undefined) {
            values.push(fields[column]);
            sets.push(`${column} = $${values.length}`);
        }
    }

    if (sets.length === 0) {
        return findById(id);
    }

    values.push(id);

    const result = await pool.query(
        `UPDATE users SET ${sets.join(", ")}, updated_at = NOW()
         WHERE id = $${values.length}
         RETURNING ${PUBLIC_COLUMNS}`,
        values
    );

    return (result.rows[0] as User | undefined) ?? null;
}

export async function remove(id: number) {
    const result = await pool.query("DELETE FROM users WHERE id = $1", [id]);

    return (result.rowCount ?? 0) > 0;
}

export async function countAdmins() {
    const result = await pool.query(
        "SELECT COUNT(*)::int AS total FROM users WHERE is_admin = TRUE"
    );

    return result.rows[0].total as number;
}

/** Avaliações de um usuário (com título do filme), usadas no cálculo de estatísticas. */
export async function findReviewsForStats(userId: number) {
    const result = await pool.query(
        `SELECT r.movie_id, m.title AS movie_title, r.rating,
                to_char(r.watched_date, 'YYYY-MM-DD') AS watched_date
         FROM reviews r
         JOIN movies m ON m.id = r.movie_id
         WHERE r.user_id = $1`,
        [userId]
    );

    return result.rows as StatsReview[];
}
