import { Request } from "express";
import { HttpError } from "../errors/httpError";

const MAX_INT = 2147483647; // limite de INTEGER no PostgreSQL
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Corpo da requisição, sempre como objeto (Express 5 deixa undefined quando não há body). */
export function bodyOf(req: Request): Record<string, unknown> {
    const body = req.body;
    return body && typeof body === "object" && !Array.isArray(body) ? body : {};
}

/** Converte um valor em inteiro positivo ou lança 400. */
export function parseId(value: unknown, label = "ID"): number {
    const num = typeof value === "number" ? value : Number(value);

    if (typeof value === "boolean" || value === null || value === "" || !Number.isInteger(num) || num < 1 || num > MAX_INT) {
        throw new HttpError(400, `${label} inválido. Deve ser um número inteiro positivo`);
    }

    return num;
}


/** String obrigatória, sem espaços nas pontas. */
export function requiredString(value: unknown, field: string, maxLength = 255): string {
    if (typeof value !== "string" || value.trim() === "") {
        throw new HttpError(400, `O campo '${field}' é obrigatório`);
    }

    const trimmed = value.trim();

    if (trimmed.length > maxLength) {
        throw new HttpError(400, `O campo '${field}' deve ter no máximo ${maxLength} caracteres`);
    }

    return trimmed;
}

/** String opcional: undefined continua undefined, null/"" viram null. */
export function optionalString(value: unknown, field: string, maxLength = 255): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;

    if (typeof value !== "string") {
        throw new HttpError(400, `O campo '${field}' deve ser um texto`);
    }

    const trimmed = value.trim();

    if (trimmed.length > maxLength) {
        throw new HttpError(400, `O campo '${field}' deve ter no máximo ${maxLength} caracteres`);
    }

    return trimmed === "" ? null : trimmed;
}

export function parseEmail(value: unknown): string {
    const email = requiredString(value, "email").toLowerCase();

    if (!EMAIL_REGEX.test(email)) {
        throw new HttpError(400, "E-mail inválido");
    }

    return email;
}

export function parsePassword(value: unknown, field = "password"): string {
    if (typeof value !== "string" || value.length === 0) {
        throw new HttpError(400, `O campo '${field}' é obrigatório`);
    }

    if (value.length < 8) {
        throw new HttpError(400, "A senha deve ter pelo menos 8 caracteres");
    }

    // bcrypt só considera os primeiros 72 bytes
    if (Buffer.byteLength(value, "utf8") > 72) {
        throw new HttpError(400, "A senha deve ter no máximo 72 bytes");
    }

    return value;
}

export function parseRating(value: unknown): number {
    const rating = typeof value === "number" ? value : Number.NaN;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new HttpError(400, "A nota (rating) deve ser um número inteiro de 1 a 5");
    }

    return rating;
}

/** Data no formato YYYY-MM-DD (e que exista de verdade no calendário). */
export function parseDate(value: unknown, field = "watched_date"): string {
    if (typeof value !== "string" || !DATE_REGEX.test(value)) {
        throw new HttpError(400, `O campo '${field}' deve estar no formato YYYY-MM-DD`);
    }

    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new HttpError(400, `O campo '${field}' não é uma data válida`);
    }

    return value;
}

export function parsePosition(value: unknown): number {
    if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > MAX_INT) {
        throw new HttpError(400, "A posição (position) deve ser um número inteiro maior que zero");
    }

    return value;
}

export interface Pagination {
    limit: number;
    offset: number;
}

/** ?limit= (padrão 50, máximo 100) e ?offset= (padrão 0). */
export function parsePagination(query: Request["query"]): Pagination {
    const parse = (raw: unknown, field: string, fallback: number, min: number, max: number) => {
        if (raw === undefined) return fallback;

        const num = Number(raw);

        if (typeof raw !== "string" || raw === "" || !Number.isInteger(num) || num < min || num > max) {
            throw new HttpError(400, `O parâmetro '${field}' deve ser um inteiro entre ${min} e ${max}`);
        }

        return num;
    };

    return {
        limit: parse(query.limit, "limit", 50, 1, 100),
        offset: parse(query.offset, "offset", 0, 0, MAX_INT),
    };
}

/** ?campo=123 opcional, validado como ID. */
export function optionalIdQuery(query: Request["query"], field: string): number | undefined {
    const raw = query[field];

    if (raw === undefined) return undefined;

    return parseId(raw, `Parâmetro '${field}'`);
}
