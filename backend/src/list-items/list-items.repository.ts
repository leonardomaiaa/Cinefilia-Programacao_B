import { PoolClient } from "pg";
import { pool } from "../db";
import { ListItemRow, ListItemUpdate } from "./list-items.entity";

const SELECT_ITEM = `
    SELECT li.id, li.list_id, li.user_id, li.movie_id, li.position, li.created_at,
           m.title AS movie_title,
           m.release_year AS movie_release_year,
           m.poster_url AS movie_poster_url
    FROM list_items li
    JOIN movies m ON m.id = li.movie_id`;

export async function findByList(listId: number) {
    const result = await pool.query(
        `${SELECT_ITEM}
         WHERE li.list_id = $1
         ORDER BY li.position ASC NULLS LAST, li.id ASC`,
        [listId]
    );

    return result.rows as ListItemRow[];
}

export async function findById(id: number) {
    const result = await pool.query(`${SELECT_ITEM} WHERE li.id = $1`, [id]);

    return (result.rows[0] as ListItemRow | undefined) ?? null;
}

export async function findByListAndMovie(listId: number, movieId: number) {
    const result = await pool.query(
        "SELECT id FROM list_items WHERE list_id = $1 AND movie_id = $2",
        [listId, movieId]
    );

    return (result.rows[0] as { id: number } | undefined) ?? null;
}

/**
 * Reorganiza a lista e renumera os itens como 1..n (sem buracos nem empates).
 * Se `itemId` e `position` forem informados, esse item vai exatamente para a
 * posição pedida (os demais se ajustam em volta). Posição maior que o tamanho
 * da lista coloca o item no fim.
 */
async function renumber(client: PoolClient, listId: number, itemId?: number, position?: number) {
    const rows = await client.query(
        "SELECT id FROM list_items WHERE list_id = $1 ORDER BY position ASC NULLS LAST, id ASC",
        [listId]
    );

    const ids: number[] = rows.rows.map((row) => row.id);

    if (itemId !== undefined && position !== undefined) {
        const others = ids.filter((id) => id !== itemId);

        others.splice(Math.min(position, others.length + 1) - 1, 0, itemId);
        ids.splice(0, ids.length, ...others);
    }

    await client.query(
        `UPDATE list_items li SET position = t.pos
         FROM unnest($2::int[]) WITH ORDINALITY AS t(id, pos)
         WHERE li.id = t.id AND li.list_id = $1`,
        [listId, ids]
    );
}

/** Roda a função dentro de uma transação, travando a lista para evitar conflito entre edições simultâneas. */
async function withListLock<T>(listId: number, work: (client: PoolClient) => Promise<T>) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        await client.query("SELECT id FROM lists WHERE id = $1 FOR UPDATE", [listId]);

        const result = await work(client);

        await client.query("COMMIT");

        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function create(
    listId: number,
    userId: number,
    movieId: number,
    position: number | null
) {
    return withListLock(listId, async (client) => {
        // Entra no fim da lista; se uma posição foi pedida, o item é movido para ela em seguida
        const result = await client.query(
            `INSERT INTO list_items (list_id, user_id, movie_id, position)
             VALUES (
                $1, $2, $3,
                (SELECT COALESCE(MAX(position), 0) + 1 FROM list_items WHERE list_id = $1)
             )
             RETURNING id`,
            [listId, userId, movieId]
        );

        const id = result.rows[0].id as number;

        if (position !== null) {
            await renumber(client, listId, id, position);
        }

        return id;
    });
}

export async function update(listId: number, id: number, fields: ListItemUpdate) {
    return withListLock(listId, async (client) => {
        if (fields.movie_id !== undefined) {
            await client.query(
                "UPDATE list_items SET movie_id = $1 WHERE id = $2",
                [fields.movie_id, id]
            );
        }

        if (fields.position !== undefined) {
            await renumber(client, listId, id, fields.position);
        }

        return true;
    });
}

export async function remove(listId: number, id: number) {
    return withListLock(listId, async (client) => {
        const result = await client.query("DELETE FROM list_items WHERE id = $1", [id]);

        // Fecha o buraco deixado pelo item removido
        await renumber(client, listId);

        return (result.rowCount ?? 0) > 0;
    });
}
