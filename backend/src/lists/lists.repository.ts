import { pool } from "../db";
import { ListRow, ListUpdate } from "./lists.entity";

const SELECT_LIST = `
    SELECT l.id, l.user_id, l.name, l.description, l.created_at, l.updated_at,
           (SELECT COUNT(*)::int FROM list_items li WHERE li.list_id = l.id) AS items_count
    FROM lists l`;

export async function findByUser(userId: number, limit: number, offset: number) {
    const result = await pool.query(
        `${SELECT_LIST}
         WHERE l.user_id = $1
         ORDER BY l.created_at DESC, l.id DESC
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
    );

    return result.rows as ListRow[];
}

export async function findById(id: number) {
    const result = await pool.query(`${SELECT_LIST} WHERE l.id = $1`, [id]);

    return (result.rows[0] as ListRow | undefined) ?? null;
}

/** Cria a lista e, se houver, os filmes escolhidos (na ordem recebida) numa única transação. */
export async function create(
    userId: number,
    name: string,
    description: string | null,
    movieIds: number[]
) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const created = await client.query(
            `INSERT INTO lists (user_id, name, description)
             VALUES ($1, $2, $3)
             RETURNING id`,
            [userId, name, description]
        );

        const listId = created.rows[0].id as number;

        if (movieIds.length > 0) {
            await client.query(
                `INSERT INTO list_items (list_id, user_id, movie_id, position)
                 SELECT $1, $2, t.movie_id, t.position
                 FROM unnest($3::int[]) WITH ORDINALITY AS t(movie_id, position)`,
                [listId, userId, movieIds]
            );
        }

        await client.query("COMMIT");

        return listId;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function update(id: number, fields: ListUpdate) {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (fields.name !== undefined) {
        values.push(fields.name);
        sets.push(`name = $${values.length}`);
    }

    if (fields.description !== undefined) {
        values.push(fields.description);
        sets.push(`description = $${values.length}`);
    }

    values.push(id);

    const result = await pool.query(
        `UPDATE lists SET ${sets.join(", ")}${sets.length ? ", " : ""}updated_at = NOW()
         WHERE id = $${values.length}`,
        values
    );

    return (result.rowCount ?? 0) > 0;
}

export async function remove(id: number) {
    const result = await pool.query("DELETE FROM lists WHERE id = $1", [id]);

    return (result.rowCount ?? 0) > 0;
}
