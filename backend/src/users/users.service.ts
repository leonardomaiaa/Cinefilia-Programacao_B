import bcrypt from "bcryptjs";
import { HttpError } from "../errors/httpError";
import { AuthUser, UserUpdate } from "./users.entity";
import * as usersRepository from "./users.repository";
import { computeStats } from "./stats";
import {
    parseEmail,
    parsePassword,
    requiredString,
    Pagination,
} from "../utils/validation";

/** Dono da conta ou administrador. */
function canManage(actor: AuthUser, targetId: number) {
    return actor.is_admin || actor.id === targetId;
}

function assertCanManage(actor: AuthUser, targetId: number) {
    // Responde 403 antes de checar se o usuário existe, para não revelar quais IDs existem
    if (!canManage(actor, targetId)) {
        throw new HttpError(403, "Você só pode acessar a sua própria conta");
    }
}

export async function list(pagination: Pagination) {
    return usersRepository.findAll(pagination.limit, pagination.offset);
}

export async function getById(actor: AuthUser, id: number) {
    assertCanManage(actor, id);

    const user = await usersRepository.findById(id);

    if (!user) {
        throw new HttpError(404, "Usuário não encontrado");
    }

    return user;
}

export async function update(actor: AuthUser, id: number, body: Record<string, unknown>) {
    assertCanManage(actor, id);

    const target = await usersRepository.findWithPasswordById(id);

    if (!target) {
        throw new HttpError(404, "Usuário não encontrado");
    }

    const fields: UserUpdate = {};

    if (body.name !== undefined) {
        fields.name = requiredString(body.name, "name");
    }

    if (body.email !== undefined) {
        const email = parseEmail(body.email);

        if (email !== target.email) {
            const existing = await usersRepository.findByEmail(email);

            if (existing && existing.id !== id) {
                throw new HttpError(409, "E-mail já cadastrado");
            }

            fields.email = email;
        }
    }

    if (body.password !== undefined) {
        const newPassword = parsePassword(body.password, "password");

        // Quem troca a própria senha precisa provar que conhece a senha atual
        if (actor.id === id) {
            if (typeof body.current_password !== "string" || body.current_password === "") {
                throw new HttpError(400, "Informe a senha atual (current_password) para definir uma nova");
            }

            const matches = await bcrypt.compare(body.current_password, target.password_hash);

            if (!matches) {
                throw new HttpError(400, "Senha atual incorreta");
            }
        }

        fields.password_hash = await bcrypt.hash(newPassword, 10);
    }

    if (body.is_admin !== undefined) {
        if (!actor.is_admin) {
            throw new HttpError(403, "Apenas administradores podem alterar permissões");
        }

        if (typeof body.is_admin !== "boolean") {
            throw new HttpError(400, "O campo 'is_admin' deve ser true ou false");
        }

        // Nunca deixar o sistema sem nenhum administrador
        if (target.is_admin && body.is_admin === false && (await usersRepository.countAdmins()) <= 1) {
            throw new HttpError(409, "Não é possível remover o último administrador");
        }

        fields.is_admin = body.is_admin;
    }

    if (body.name === undefined && body.email === undefined && body.password === undefined && body.is_admin === undefined) {
        throw new HttpError(400, "Informe ao menos um campo para atualizar: name, email, password ou is_admin");
    }

    const updated = await usersRepository.update(id, fields);

    if (!updated) {
        throw new HttpError(404, "Usuário não encontrado");
    }

    return updated;
}

export async function remove(actor: AuthUser, id: number) {
    assertCanManage(actor, id);

    const target = await usersRepository.findById(id);

    if (!target) {
        throw new HttpError(404, "Usuário não encontrado");
    }

    if (target.is_admin && (await usersRepository.countAdmins()) <= 1) {
        throw new HttpError(409, "Não é possível remover o último administrador");
    }

    await usersRepository.remove(id);
}

/** Estatísticas do diário do usuário (calculadas a partir das avaliações). */
export async function stats(actor: AuthUser, id: number) {
    assertCanManage(actor, id);

    const user = await usersRepository.findById(id);

    if (!user) {
        throw new HttpError(404, "Usuário não encontrado");
    }

    return computeStats(await usersRepository.findReviewsForStats(id));
}
