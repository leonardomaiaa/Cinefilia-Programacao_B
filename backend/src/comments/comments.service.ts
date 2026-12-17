import { HttpError } from "../errors/httpError";
import { AuthUser } from "../users/users.entity";
import * as reviewsRepository from "../reviews/reviews.repository";
import * as commentsRepository from "./comments.repository";
import { Pagination, requiredString } from "../utils/validation";

const MAX_COMMENT_TEXT = 2000;

async function assertReviewExists(reviewId: number) {
    const review = await reviewsRepository.findById(reviewId);

    if (!review) {
        throw new HttpError(404, "Avaliação não encontrada");
    }
}

export async function listByReview(reviewId: number, pagination: Pagination) {
    await assertReviewExists(reviewId);

    return commentsRepository.findByReview(reviewId, pagination.limit, pagination.offset);
}

export async function getById(id: number) {
    const comment = await commentsRepository.findById(id);

    if (!comment) {
        throw new HttpError(404, "Comentário não encontrado");
    }

    return comment;
}

/** Qualquer usuário autenticado pode comentar a avaliação de qualquer pessoa (inclusive a própria). */
export async function create(actor: AuthUser, reviewId: number, body: Record<string, unknown>) {
    const text = requiredString(body.text, "text", MAX_COMMENT_TEXT);

    await assertReviewExists(reviewId);

    const id = await commentsRepository.create(reviewId, actor.id, text);

    return getById(id);
}

export async function update(actor: AuthUser, id: number, body: Record<string, unknown>) {
    const comment = await getById(id);

    if (comment.user_id !== actor.id) {
        throw new HttpError(403, "Você só pode editar os seus próprios comentários");
    }

    const text = requiredString(body.text, "text", MAX_COMMENT_TEXT);

    await commentsRepository.update(id, text);

    return getById(id);
}

export async function remove(actor: AuthUser, id: number) {
    const comment = await getById(id);

    // O autor remove o próprio comentário; administradores removem qualquer um (moderação)
    if (comment.user_id !== actor.id && !actor.is_admin) {
        throw new HttpError(403, "Você só pode remover os seus próprios comentários");
    }

    await commentsRepository.remove(id);
}
