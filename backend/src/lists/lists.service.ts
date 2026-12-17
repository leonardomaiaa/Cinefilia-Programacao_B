import { HttpError } from "../errors/httpError";
import { AuthUser } from "../users/users.entity";
import * as moviesRepository from "../movies/movies.repository";
import * as listItemsRepository from "../list-items/list-items.repository";
import * as listsRepository from "./lists.repository";
import { ListRow, ListUpdate } from "./lists.entity";
import {
    optionalString,
    parseId,
    Pagination,
    requiredString,
} from "../utils/validation";

const MAX_MOVIES_ON_CREATE = 200;

/**
 * Listas são privadas. Para quem não é o dono (inclusive administradores) a lista
 * simplesmente "não existe": respondemos 404, sem revelar que o ID está em uso.
 */
export async function getOwnedList(actor: AuthUser, id: number): Promise<ListRow> {
    const list = await listsRepository.findById(id);

    if (!list || list.user_id !== actor.id) {
        throw new HttpError(404, "Lista não encontrada");
    }

    return list;
}

export async function listMine(actor: AuthUser, pagination: Pagination) {
    return listsRepository.findByUser(actor.id, pagination.limit, pagination.offset);
}

export async function getWithItems(actor: AuthUser, id: number) {
    const list = await getOwnedList(actor, id);
    const items = await listItemsRepository.findByList(id);

    return { list, items };
}

export async function create(actor: AuthUser, body: Record<string, unknown>) {
    const name = requiredString(body.name, "name");
    const description = optionalString(body.description, "description", 5000) ?? null;

    // Filmes escolhidos já na criação (opcional): [1, 3, 5]
    let movieIds: number[] = [];

    if (body.movie_ids !== undefined) {
        if (!Array.isArray(body.movie_ids)) {
            throw new HttpError(400, "O campo 'movie_ids' deve ser uma lista de IDs de filmes");
        }

        if (body.movie_ids.length > MAX_MOVIES_ON_CREATE) {
            throw new HttpError(400, `Informe no máximo ${MAX_MOVIES_ON_CREATE} filmes na criação da lista`);
        }

        // Remove repetidos mantendo a ordem em que o usuário escolheu
        movieIds = [...new Set(body.movie_ids.map((id) => parseId(id, "ID de filme em movie_ids")))];

        const existing = new Set(await moviesRepository.findExistingIds(movieIds));
        const missing = movieIds.filter((id) => !existing.has(id));

        if (missing.length > 0) {
            throw new HttpError(404, `Filme(s) não encontrado(s): ${missing.join(", ")}`);
        }
    }

    const id = await listsRepository.create(actor.id, name, description, movieIds);

    return getWithItems(actor, id);
}

export async function update(actor: AuthUser, id: number, body: Record<string, unknown>) {
    await getOwnedList(actor, id);

    const fields: ListUpdate = {};

    if (body.name !== undefined) {
        fields.name = requiredString(body.name, "name");
    }

    if (body.description !== undefined) {
        fields.description = optionalString(body.description, "description", 5000);
    }

    if (Object.keys(fields).length === 0) {
        throw new HttpError(400, "Informe ao menos um campo para atualizar: name ou description");
    }

    await listsRepository.update(id, fields);

    return getWithItems(actor, id);
}

export async function remove(actor: AuthUser, id: number) {
    await getOwnedList(actor, id);

    await listsRepository.remove(id);
}
