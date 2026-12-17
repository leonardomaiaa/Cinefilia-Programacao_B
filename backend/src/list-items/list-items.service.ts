import { HttpError } from "../errors/httpError";
import { AuthUser } from "../users/users.entity";
import * as moviesRepository from "../movies/movies.repository";
import { getOwnedList } from "../lists/lists.service";
import * as listItemsRepository from "./list-items.repository";
import { ListItemUpdate } from "./list-items.entity";
import { parseId, parsePosition } from "../utils/validation";

/**
 * Itens são privados do dono da lista. Quem não é o dono recebe 404, tanto para
 * lista inexistente quanto para lista de outra pessoa.
 */
async function getOwnedItem(actor: AuthUser, listId: number, itemId: number) {
    await getOwnedList(actor, listId);

    const item = await listItemsRepository.findById(itemId);

    // O item precisa pertencer a essa lista e a esse usuário
    if (!item || item.list_id !== listId || item.user_id !== actor.id) {
        throw new HttpError(404, "Item não encontrado nesta lista");
    }

    return item;
}

async function assertMovieExists(movieId: number) {
    const movie = await moviesRepository.getById(movieId);

    if (!movie) {
        throw new HttpError(404, "Filme não encontrado");
    }
}

async function assertMovieNotInList(listId: number, movieId: number, ignoreItemId?: number) {
    const existing = await listItemsRepository.findByListAndMovie(listId, movieId);

    if (existing && existing.id !== ignoreItemId) {
        throw new HttpError(409, "Este filme já está na lista");
    }
}

export async function list(actor: AuthUser, listId: number) {
    await getOwnedList(actor, listId);

    return listItemsRepository.findByList(listId);
}

export async function getById(actor: AuthUser, listId: number, itemId: number) {
    return getOwnedItem(actor, listId, itemId);
}

export async function create(actor: AuthUser, listId: number, body: Record<string, unknown>) {
    await getOwnedList(actor, listId);

    const movieId = parseId(body.movie_id, "movie_id");
    const position = body.position === undefined || body.position === null
        ? null
        : parsePosition(body.position);

    await assertMovieExists(movieId);
    await assertMovieNotInList(listId, movieId);

    // user_id vem sempre do token: o item pertence ao dono da lista
    const id = await listItemsRepository.create(listId, actor.id, movieId, position);

    return getOwnedItem(actor, listId, id);
}

export async function update(actor: AuthUser, listId: number, itemId: number, body: Record<string, unknown>) {
    await getOwnedItem(actor, listId, itemId);

    const fields: ListItemUpdate = {};

    if (body.movie_id !== undefined) {
        fields.movie_id = parseId(body.movie_id, "movie_id");

        await assertMovieExists(fields.movie_id);
        await assertMovieNotInList(listId, fields.movie_id, itemId);
    }

    if (body.position !== undefined) {
        fields.position = parsePosition(body.position);
    }

    if (Object.keys(fields).length === 0) {
        throw new HttpError(400, "Informe ao menos um campo para atualizar: movie_id ou position");
    }

    await listItemsRepository.update(listId, itemId, fields);

    return getOwnedItem(actor, listId, itemId);
}

export async function remove(actor: AuthUser, listId: number, itemId: number) {
    await getOwnedItem(actor, listId, itemId);

    await listItemsRepository.remove(listId, itemId);
}
