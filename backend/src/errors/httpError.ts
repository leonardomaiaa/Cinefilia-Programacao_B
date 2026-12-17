/**
 * Erro com status HTTP. O errorHandler usa `statusCode` para montar a resposta.
 */
export class HttpError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
        super(message);
        this.name = "HttpError";
        this.statusCode = statusCode;
    }
}
