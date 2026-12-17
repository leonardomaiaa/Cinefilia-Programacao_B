import { Request } from "express";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

/**
 * Armazenamento das imagens (pôsteres) dos filmes.
 *
 * Implementação atual: disco local, dentro de `UPLOADS_DIR` (padrão: ./uploads).
 * No banco fica apenas o caminho relativo (ex.: /uploads/posters/abc.jpg), e a API
 * devolve a URL completa. Para trocar por S3/Cloudinary no futuro, só este arquivo
 * precisa mudar: o contrato da API (campo `poster_url`) continua igual.
 */

export const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR ?? "uploads");
export const UPLOADS_URL_PREFIX = "/uploads";

const POSTERS_DIR = path.join(UPLOADS_DIR, "posters");
const POSTERS_URL_PREFIX = `${UPLOADS_URL_PREFIX}/posters/`;

export const MAX_POSTER_SIZE = 5 * 1024 * 1024; // 5 MB

export type ImageType = { ext: "jpg" | "png" | "webp"; mime: string };

/** Descobre o tipo real da imagem pelos primeiros bytes (não confia no que o cliente declara). */
export function detectImageType(buffer: Buffer): ImageType | null {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { ext: "jpg", mime: "image/jpeg" };
    }

    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        return { ext: "png", mime: "image/png" };
    }

    if (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return { ext: "webp", mime: "image/webp" };
    }

    return null;
}

/** Garante que a pasta de uploads existe (chamado na inicialização). */
export async function ensureUploadsDir() {
    await fs.mkdir(POSTERS_DIR, { recursive: true });
}

/** Grava o pôster com um nome aleatório e devolve o caminho relativo para salvar no banco. */
export async function savePoster(buffer: Buffer, type: ImageType): Promise<string> {
    await ensureUploadsDir();

    const fileName = `${crypto.randomUUID()}.${type.ext}`;

    await fs.writeFile(path.join(POSTERS_DIR, fileName), buffer);

    return `${POSTERS_URL_PREFIX}${fileName}`;
}

/** Apaga o arquivo se o pôster for um upload local. URLs externas (TMDB etc.) são ignoradas. */
export async function deletePosterIfLocal(posterUrl: string | null | undefined) {
    if (!posterUrl || !posterUrl.startsWith(POSTERS_URL_PREFIX)) return;

    const fileName = path.basename(posterUrl);

    await fs.rm(path.join(POSTERS_DIR, fileName), { force: true });
}

/** URL base pública da API. Defina PUBLIC_URL em produção (ex.: https://api.cinefilia.com). */
function baseUrl(req: Request) {
    const configured = process.env.PUBLIC_URL?.replace(/\/+$/, "");

    return configured ?? `${req.protocol}://${req.get("host")}`;
}

/** Transforma caminhos locais (/uploads/...) em URL completa; URLs externas passam direto. */
export function assetUrl(req: Request, value: string | null | undefined): string | null {
    if (!value) return null;

    return value.startsWith("/") ? `${baseUrl(req)}${value}` : value;
}
