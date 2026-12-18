import { Request, Response, NextFunction } from "express";
import * as reviewsService from "./reviews.service";
import { ReviewRow } from "./reviews.entity";
import { getAuthUser } from "../middlewares/auth.middleware";
import { assetUrl } from "../storage/storage";
import {
    bodyOf,
    optionalIdQuery,
    parseId,
    parsePagination,
} from "../utils/validation";

/**
 * @swagger
 * components:
 *   schemas:
 *     Review:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         user_id:
 *           type: integer
 *         movie_id:
 *           type: integer
 *         rating:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *           description: Nota de 1 a 5
 *         text:
 *           type: string
 *           nullable: true
 *           description: Resenha escrita pelo usuário
 *         watched_date:
 *           type: string
 *           format: date
 *           description: Data em que o filme foi assistido (YYYY-MM-DD)
 *         comments_count:
 *           type: integer
 *           description: Quantidade de comentários na avaliação
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             name:
 *               type: string
 *         movie:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             title:
 *               type: string
 *             poster_url:
 *               type: string
 *               nullable: true
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *       example:
 *         id: 1
 *         user_id: 1
 *         movie_id: 1
 *         rating: 5
 *         text: "Um dos melhores filmes que já vi."
 *         watched_date: "2026-08-01"
 *         comments_count: 1
 *         user: { id: 1, name: "Leonardo" }
 *         movie: { id: 1, title: "A Origem", poster_url: "https://image.tmdb.org/t/p/w500/example1.jpg" }
 *         created_at: "2026-08-01T20:00:00.000Z"
 *         updated_at: "2026-08-01T20:00:00.000Z"
 */

export function toReviewResponse(req: Request, row: ReviewRow) {
    return {
        id: row.id,
        user_id: row.user_id,
        movie_id: row.movie_id,
        rating: row.rating,
        text: row.text,
        watched_date: row.watched_date,
        comments_count: row.comments_count,
        user: { id: row.user_id, name: row.user_name },
        movie: {
            id: row.movie_id,
            title: row.movie_title,
            poster_url: assetUrl(req, row.movie_poster_url),
        },
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const rows = await reviewsService.list({
            movieId: optionalIdQuery(req.query, "movie_id"),
            userId: optionalIdQuery(req.query, "user_id"),
            ...parsePagination(req.query),
        });

        res.json(rows.map((row) => toReviewResponse(req, row)));
    } catch (error) {
        next(error);
    }
}

export async function statistics(req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await reviewsService.getStatistics(getAuthUser(req).id));
    } catch (error) {
        next(error);
    }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
    try {
        const review = await reviewsService.getById(parseId(req.params.id, "ID da avaliação"));

        res.json(toReviewResponse(req, review));
    } catch (error) {
        next(error);
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const review = await reviewsService.create(getAuthUser(req), bodyOf(req));

        res.status(201).json({
            message: "Avaliação criada com sucesso",
            review: toReviewResponse(req, review),
        });
    } catch (error) {
        next(error);
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const review = await reviewsService.update(
            getAuthUser(req),
            parseId(req.params.id, "ID da avaliação"),
            bodyOf(req)
        );

        res.status(200).json({
            message: "Avaliação atualizada com sucesso",
            review: toReviewResponse(req, review),
        });
    } catch (error) {
        next(error);
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        await reviewsService.remove(
            getAuthUser(req),
            parseId(req.params.id, "ID da avaliação")
        );

        res.status(200).json({ message: "Avaliação removida com sucesso" });
    } catch (error) {
        next(error);
    }
}
