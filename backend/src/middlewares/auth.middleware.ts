import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { HttpError } from "../errors/httpError";
import { AuthUser } from "../users/users.entity";
import * as usersRepository from "../users/users.repository";

/**
 * Valida o token JWT e carrega o usuário do banco em `req.user`.
 *
 * O usuário (e o is_admin) é lido do banco a cada requisição, e não do token,
 * para que remover um usuário ou retirar suas permissões tenha efeito imediato.
 */
export async function authenticateToken(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const authHeader = req.headers.authorization;

    const token = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7)
        : null;

    const secret = process.env.JWT_SECRET;

    if (!token) {
        res.status(401).json({ message: "Token não informado" });
        return;
    }

    if (!secret) {
        res.status(500).json({
            message: "Configuração de autenticação ausente"
        });
        return;
    }

    let userId: number;

    try {
        const payload = jwt.verify(token, secret);
        userId = typeof payload === "object" ? Number(payload.id) : Number.NaN;
    } catch {
        res.status(401).json({
            message: "Token inválido ou expirado"
        });
        return;
    }

    try {
        const user = Number.isInteger(userId)
            ? await usersRepository.findAuthById(userId)
            : null;

        if (!user) {
            res.status(401).json({
                message: "Token inválido ou expirado"
            });
            return;
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
}

/** Deve ser usado depois de authenticateToken. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
    if (!req.user?.is_admin) {
        next(new HttpError(403, "Acesso restrito a administradores"));
        return;
    }

    next();
}

/** Retorna o usuário autenticado (rotas protegidas por authenticateToken). */
export function getAuthUser(req: Request): AuthUser {
    if (!req.user) {
        throw new HttpError(401, "Token não informado");
    }

    return req.user;
}
