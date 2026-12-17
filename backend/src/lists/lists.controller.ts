import { Request, Response, NextFunction } from "express";
import * as listsService from "./lists.service";
import { ListRow } from "./lists.entity";
import { ListItemRow } from "../list-items/list-items.entity";
import { toListItemResponse } from "../list-items/list-items.controller";
import { getAuthUser } from "../middlewares/auth.middleware";
import { bodyOf, parseId, parsePagination } from "../utils/validation";

/**
 * @swagger
 * components:
 *   schemas:
 *     List:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         user_id:
 *           type: integer
 *           description: Dono da lista
 *         name:
 *           type: string
 *         description:
 *           type: string
 *           nullable: true
 *         items_count:
 *           type: integer
 *           description: Quantidade de filmes na lista
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *       example:
 *         id: 1
 *         user_id: 1
 *         name: "Favoritos de todos os tempos"
 *         description: "Filmes que eu assistiria de novo sem pensar duas vezes."
 *         items_count: 2
 *         created_at: "2026-08-01T20:00:00.000Z"
 *         updated_at: "2026-08-01T20:00:00.000Z"
 *     ListWithItems:
 *       allOf:
 *         - $ref: '#/components/schemas/List'
 *         - type: object
 *           properties:
 *             items:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ListItem'
 */

function toListResponse(row: ListRow) {
    return {
        id: row.id,
        user_id: row.user_id,
        name: row.name,
        description: row.description,
        items_count: row.items_count,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

function toListWithItemsResponse(req: Request, data: { list: ListRow; items: ListItemRow[] }) {
    return {
        ...toListResponse(data.list),
        items: data.items.map((item) => toListItemResponse(req, item)),
    };
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const lists = await listsService.listMine(getAuthUser(req), parsePagination(req.query));

        res.json(lists.map(toListResponse));
    } catch (error) {
        next(error);
    }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
    try {
        const data = await listsService.getWithItems(
            getAuthUser(req),
            parseId(req.params.id, "ID da lista")
        );

        res.json(toListWithItemsResponse(req, data));
    } catch (error) {
        next(error);
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const data = await listsService.create(getAuthUser(req), bodyOf(req));

        res.status(201).json({
            message: "Lista criada com sucesso",
            list: toListWithItemsResponse(req, data),
        });
    } catch (error) {
        next(error);
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const data = await listsService.update(
            getAuthUser(req),
            parseId(req.params.id, "ID da lista"),
            bodyOf(req)
        );

        res.status(200).json({
            message: "Lista atualizada com sucesso",
            list: toListWithItemsResponse(req, data),
        });
    } catch (error) {
        next(error);
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        await listsService.remove(
            getAuthUser(req),
            parseId(req.params.id, "ID da lista")
        );

        res.status(200).json({ message: "Lista removida com sucesso" });
    } catch (error) {
        next(error);
    }
}
