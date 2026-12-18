import { HttpError } from "../errors/httpError";
import { AuthUser } from "../users/users.entity";
import * as moviesRepository from "../movies/movies.repository";
import * as reviewsRepository from "./reviews.repository";
import { calculateStatistics } from "./reviews.statistics";
import { ReviewFilters, ReviewUpdate } from "./reviews.entity";
import {
    optionalString,
    parseDate,
    parseId,
    parseRating,
} from "../utils/validation";

const MAX_REVIEW_TEXT = 10000;

export async function list(filters: ReviewFilters) {
    return reviewsRepository.findAll(filters);
}

/** Calcula as estatísticas do diário do usuário autenticado. */
export async function getStatistics(userId: number) {
    return calculateStatistics(await reviewsRepository.getStatistics(userId));
}

export async function getById(id: number) {
    const review = await reviewsRepository.findById(id);

    if (!review) {
        throw new HttpError(404, "Avaliação não encontrada");
    }

    return review;
}

export async function create(actor: AuthUser, body: Record<string, unknown>) {
    const movieId = parseId(body.movie_id, "movie_id");
    const rating = parseRating(body.rating);
    const text = optionalString(body.text, "text", MAX_REVIEW_TEXT) ?? null;
    const watchedDate = body.watched_date === undefined || body.watched_date === null
        ? null
        : parseDate(body.watched_date);

    const movie = await moviesRepository.getById(movieId);

    if (!movie) {
        throw new HttpError(404, "Filme não encontrado");
    }

    const id = await reviewsRepository.create(actor.id, movieId, rating, text, watchedDate);

    return getById(id);
}

export async function update(actor: AuthUser, id: number, body: Record<string, unknown>) {
    const review = await getById(id);

    // Só o autor edita a própria avaliação (administradores podem apenas removê-la)
    if (review.user_id !== actor.id) {
        throw new HttpError(403, "Você só pode editar as suas próprias avaliações");
    }

    const fields: ReviewUpdate = {};

    if (body.rating !== undefined) {
        fields.rating = parseRating(body.rating);
    }

    if (body.text !== undefined) {
        fields.text = optionalString(body.text, "text", MAX_REVIEW_TEXT);
    }

    if (body.watched_date !== undefined) {
        fields.watched_date = parseDate(body.watched_date);
    }

    if (Object.keys(fields).length === 0) {
        throw new HttpError(400, "Informe ao menos um campo para atualizar: rating, text ou watched_date");
    }

    await reviewsRepository.update(id, fields);

    return getById(id);
}

export async function remove(actor: AuthUser, id: number) {
    const review = await getById(id);

    // O autor remove a própria avaliação; administradores removem qualquer uma
    if (review.user_id !== actor.id && !actor.is_admin) {
        throw new HttpError(403, "Você só pode remover as suas próprias avaliações");
    }

    await reviewsRepository.remove(id);
}
