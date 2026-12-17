import { Request, Response, NextFunction } from "express";

// Códigos de erro do PostgreSQL que fazem sentido devolver como erro do cliente
// (rede de segurança: os services já validam a maior parte antes de chegar no banco)
const PG_ERRORS: Record<string, { statusCode: number; message: string }> = {
  "23505": { statusCode: 409, message: "Registro duplicado" },
  "23503": { statusCode: 400, message: "Referência inválida: registro relacionado não existe" },
  "23514": { statusCode: 400, message: "Valor fora do permitido" },
  "22P02": { statusCode: 400, message: "Valor em formato inválido" },
  "22003": { statusCode: 400, message: "Valor numérico fora do intervalo permitido" },
};

export function errorHandler(
  error: Error & { statusCode?: number; code?: string },
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const pgError = error.code ? PG_ERRORS[error.code] : undefined;
  const statusCode = error.statusCode ?? pgError?.statusCode ?? 500;
  const message = error.statusCode ? error.message : (pgError?.message ?? error.message);

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    error: {
      message:
        statusCode >= 500
          ? "Erro interno do servidor"
          : message,
    },
  });
}
