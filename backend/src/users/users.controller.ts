import { Request, Response, NextFunction } from "express";
import * as usersService from "./users.service";
import { getAuthUser } from "../middlewares/auth.middleware";
import { bodyOf, parseId, parsePagination } from "../utils/validation";

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - id
 *         - name
 *         - email
 *         - is_admin
 *         - created_at
 *       properties:
 *         id:
 *           type: integer
 *           description: ID interno do usuário, gerado automaticamente
 *         name:
 *           type: string
 *           description: Nome completo do usuário
 *         email:
 *           type: string
 *           format: email
 *           description: Endereço de e-mail do usuário
 *         is_admin:
 *           type: boolean
 *           description: Indica se o usuário é administrador
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Data de criação do registro no banco
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Data da última atualização do registro
 *       example:
 *         id: 1
 *         name: "João Silva"
 *         email: "joao@email.com"
 *         is_admin: false
 *         created_at: "2026-11-03T16:45:00.000Z"
 *         updated_at: "2026-11-03T16:45:00.000Z"
 */

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const users = await usersService.list(parsePagination(req.query));

        res.json(users);
    } catch (error) {
        next(error);
    }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
    try {
        const user = await usersService.getById(
            getAuthUser(req),
            parseId(req.params.id, "ID do usuário")
        );

        res.json(user);
    } catch (error) {
        next(error);
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const user = await usersService.update(
            getAuthUser(req),
            parseId(req.params.id, "ID do usuário"),
            bodyOf(req)
        );

        res.status(200).json({
            message: "Usuário atualizado com sucesso",
            user
        });
    } catch (error) {
        next(error);
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        await usersService.remove(
            getAuthUser(req),
            parseId(req.params.id, "ID do usuário")
        );

        res.status(200).json({ message: "Usuário removido com sucesso" });
    } catch (error) {
        next(error);
    }
}

export async function stats(req: Request, res: Response, next: NextFunction) {
    try {
        const result = await usersService.stats(
            getAuthUser(req),
            parseId(req.params.id, "ID do usuário")
        );
        res.json(result);
    } catch (error) {
        next(error);
    }
}
