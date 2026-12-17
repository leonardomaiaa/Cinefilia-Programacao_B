import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { HttpError } from "../errors/httpError";
import { MAX_POSTER_SIZE } from "../storage/storage";

// O arquivo fica na memória (limite de 5 MB) para ser validado antes de ir para o disco
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_POSTER_SIZE, files: 1 },
}).single("poster");

/** Recebe multipart/form-data com a imagem no campo "poster". */
export function uploadPoster(req: Request, res: Response, next: NextFunction) {
    upload(req, res, (error: unknown) => {
        if (error instanceof multer.MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                next(new HttpError(413, `A imagem deve ter no máximo ${MAX_POSTER_SIZE / 1024 / 1024} MB`));
                return;
            }

            next(new HttpError(400, "Envie uma única imagem no campo 'poster'"));
            return;
        }

        next(error);
    });
}
