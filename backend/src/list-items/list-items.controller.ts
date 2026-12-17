import { Request, Response, NextFunction } from "express";
import * as listItemsService from "./list-items.service";
import { ListItemRow } from "./list-items.entity";
import { getAuthUser } from "../middlewares/auth.middleware";
import { assetUrl } from "../storage/storage";
import { bodyOf, parseId } from "../utils/validation";

/**
 * @swagger
 * components:
 *   schemas:
 *     ListItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         list_id:
 *           type: integer
 *           description: Lista à qual o item pertence
 *         user_id:
 *           type: integer
 *           description: Dono do item (sempre o dono da lista)
 *         movie_id:
 *           type: integer
 *         position:
 *           type: integer
 *           description: Posição do filme na lista (1 = primeiro)
 *         movie:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             title:
 *               type: string
 *             release_year:
 *               type: integer
 *               nullable: true
 *             poster_url:
 *               type: string
 *               nullable: true
 *         created_at:
 *           type: string
 *           format: date-time
 *       example:
 *         id: 1
 *         list_id: 1
 *         user_id: 1
 *         movie_id: 1
 *         position: 1
 *         movie: { id: 1, title: "A Origem", release_year: 2010, poster_url: "https://image.tmdb.org/t/p/w500/example1.jpg" }
 *         created_at: "2026-08-01T20:00:00.000Z"
 */

export function toListItemResponse(req: Request, row: ListItemRow) {
    return {
        id: row.id,
        list_id: row.list_id,
        user_id: row.user_id,
        movie_id: row.movie_id,
        position: row.position,
        movie: {
            id: row.movie_id,
            title: row.movie_title,
            release_year: row.movie_release_year,
            poster_url: assetUrl(req, row.movie_poster_url),
        },
        created_at: row.created_at,
    };
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const items = await listItemsService.list(
            getAuthUser(req),
            parseId(req.params.listId, "ID da lista")
        );

        res.json(items.map((item) => toListItemResponse(req, item)));
    } catch (error) {
        next(error);
    }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
    try {
        const item = await listItemsService.getById(
            getAuthUser(req),
            parseId(req.params.listId, "ID da lista"),
            parseId(req.params.itemId, "ID do item")
        );

        res.json(toListItemResponse(req, item));
    } catch (error) {
        next(error);
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const item = await listItemsService.create(
            getAuthUser(req),
            parseId(req.params.listId, "ID da lista"),
            bodyOf(req)
        );

        res.status(201).json({
            message: "Filme adicionado à lista com sucesso",
            item: toListItemResponse(req, item),
        });
    } catch (error) {
        next(error);
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const item = await listItemsService.update(
            getAuthUser(req),
            parseId(req.params.listId, "ID da lista"),
            parseId(req.params.itemId, "ID do item"),
            bodyOf(req)
        );

        res.status(200).json({
            message: "Item da lista atualizado com sucesso",
            item: toListItemResponse(req, item),
        });
    } catch (error) {
        next(error);
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        await listItemsService.remove(
            getAuthUser(req),
            parseId(req.params.listId, "ID da lista"),
            parseId(req.params.itemId, "ID do item")
        );

        res.status(200).json({ message: "Filme removido da lista com sucesso" });
    } catch (error) {
        next(error);
    }
}
