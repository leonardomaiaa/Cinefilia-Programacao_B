import { Request, Response, NextFunction } from "express";
import * as commentsService from "./comments.service";
import { CommentRow } from "./comments.entity";
import { getAuthUser } from "../middlewares/auth.middleware";
import { bodyOf, parseId, parsePagination } from "../utils/validation";

/**
 * @swagger
 * components:
 *   schemas:
 *     Comment:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         review_id:
 *           type: integer
 *           description: Avaliação em que o comentário foi feito
 *         user_id:
 *           type: integer
 *           description: Autor do comentário
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             name:
 *               type: string
 *         text:
 *           type: string
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *       example:
 *         id: 1
 *         review_id: 1
 *         user_id: 2
 *         user: { id: 2, name: "Amigo Teste" }
 *         text: "Concordo! Aquele final me deixou pensando por dias."
 *         created_at: "2026-08-02T12:00:00.000Z"
 *         updated_at: "2026-08-02T12:00:00.000Z"
 */

function toCommentResponse(row: CommentRow) {
    return {
        id: row.id,
        review_id: row.review_id,
        user_id: row.user_id,
        user: { id: row.user_id, name: row.user_name },
        text: row.text,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

export async function listByReview(req: Request, res: Response, next: NextFunction) {
    try {
        const comments = await commentsService.listByReview(
            parseId(req.params.reviewId, "ID da avaliação"),
            parsePagination(req.query)
        );

        res.json(comments.map(toCommentResponse));
    } catch (error) {
        next(error);
    }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
    try {
        const comment = await commentsService.getById(parseId(req.params.id, "ID do comentário"));

        res.json(toCommentResponse(comment));
    } catch (error) {
        next(error);
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const comment = await commentsService.create(
            getAuthUser(req),
            parseId(req.params.reviewId, "ID da avaliação"),
            bodyOf(req)
        );

        res.status(201).json({
            message: "Comentário criado com sucesso",
            comment: toCommentResponse(comment),
        });
    } catch (error) {
        next(error);
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const comment = await commentsService.update(
            getAuthUser(req),
            parseId(req.params.id, "ID do comentário"),
            bodyOf(req)
        );

        res.status(200).json({
            message: "Comentário atualizado com sucesso",
            comment: toCommentResponse(comment),
        });
    } catch (error) {
        next(error);
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        await commentsService.remove(
            getAuthUser(req),
            parseId(req.params.id, "ID do comentário")
        );

        res.status(200).json({ message: "Comentário removido com sucesso" });
    } catch (error) {
        next(error);
    }
}
