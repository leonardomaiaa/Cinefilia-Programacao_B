import { Request, Response, NextFunction } from "express";
import * as moviesService from "./movies.service";
import { Movie, MovieProps } from "./movies.entity";
import { HttpError } from "../errors/httpError";
import { assetUrl } from "../storage/storage";
import { parseId } from "../utils/validation";

/**
 * @swagger
 * components:
 *   schemas:
 *     Movie:
 *       type: object
 *       required:
 *         - tmdb_id
 *         - title
 *         - release_year
 *       properties:
 *         id:
 *           type: integer
 *           description: ID interno do banco de dados, gerado automaticamente
 *         tmdb_id:
 *           type: integer
 *           description: ID do filme no Total Movie Database
 *         title:
 *           type: string
 *           description: Nome do filme
 *         release_year:
 *           type: integer
 *           description: Ano de lançamento do filme (use 'integer' em vez de 'number')
 *         poster_url:
 *           type: string
 *           nullable: true
 *           description: URL completa da imagem do pôster. Pode ser um link externo (ex. TMDB) ou uma imagem enviada pela API (PUT /api/movies/{id}/poster)
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Data de criação do registro no banco
 *       example:
 *         tmdb_id: 155
 *         title: "Batman: O Cavaleiro das Trevas"
 *         release_year: 2008
 *         poster_url: "https://image.tmdb.org/t/p/w500/example2.jpg"
 */

/**
 * Converte o Movie para o JSON da resposta. (JSON.stringify direto na classe
 * exporia os campos privados como _id, _title...). O pôster enviado pela API
 * é devolvido como URL completa.
 */
function toMovieResponse(req: Request, movie: Movie) {
    return {
        id: movie.id,
        tmdb_id: movie.tmdb_id,
        title: movie.title,
        release_year: movie.release_year,
        poster_url: assetUrl(req, movie.poster_url),
        created_at: movie.created_at
    };
}

/**
 * poster_url enviado em JSON deve ser um link externo (http/https). Pôsteres locais
 * só são criados pelo endpoint de upload, para ninguém apontar para o arquivo de outro filme.
 */
function validatePosterUrl(value: unknown) {
    if (value === undefined || value === null) return;

    if (typeof value !== "string" || !/^https?:\/\/\S+$/i.test(value) || value.length > 500) {
        throw new HttpError(400, "poster_url deve ser um link http(s) de até 500 caracteres. Para enviar uma imagem, use PUT /api/movies/{id}/poster");
    }
}

export async function getAll(req: Request, res: Response, next: NextFunction) {
    try {
    // O controller recebe o array de objetos da classe Movie
    const movies: Movie[] = await moviesService.listAll();
    // Aqui ocorre a conversão técnica para JSON e o envio pela rede
    res.json(movies.map((movie) => toMovieResponse(req, movie)));
    } catch (err) {
    next(err);
}
}

export async function getById(req: Request, res: Response, next: NextFunction){
    try{
        const movieId = Number(req.params.id);

        if (isNaN(movieId)){
            const error = new Error("ID do filme inválido. Deve ser um número");
            (error as any).statusCode = 400;
            next(error);
            return;
        }
        const movie: Movie = await moviesService.getById(movieId);

        res.json(toMovieResponse(req, movie));

    }
    catch (error: any){
        next(error);
    }
}

export async function create(req: Request, res: Response, next: NextFunction){
    try{
        const {tmdb_id, title, release_year, poster_url} = req.body ?? {};
        validatePosterUrl(poster_url);

        if (!tmdb_id || !title || !release_year){
            const error = new Error("Campos obrigatórios ausentes");
            (error as any).statusCode = 400;
            next(error);
            return;

        }
        const movieData: MovieProps = {
            tmdb_id: Number(tmdb_id),
            title,
            release_year: Number(release_year),
            poster_url: poster_url ?? null

        };
        const createdMovie = await moviesService.create(movieData);
        res.status(201).json ({
            message: "Registro do filme criado com sucesso!",
            movie: toMovieResponse(req, createdMovie)
        });
    }
    catch (error: any) {
        next(error);
    }
}

export async function change(req: Request, res: Response, next: NextFunction){
    try{
        const movieId = Number(req.params.id)
        if (isNaN(movieId)){
            const error = new Error('ID do filme inválido. Deve ser um número');
            (error as any).statusCode = 400;
            next(error);
            return;

        }
        const {tmdb_id, title, release_year, poster_url} = req.body ?? {}
        validatePosterUrl(poster_url);

        if (!tmdb_id || !title || !release_year){
            const error = new Error("Campos obrigatórios ausentes");
            (error as any).statusCode = 400;
            next(error);
            return;
        }

        const movieData: MovieProps = {
        tmdb_id: Number(tmdb_id),
        title,
        release_year: Number(release_year),
        poster_url: poster_url ?? null
        }
        const changedMovie = await moviesService.change(movieId, movieData);
        res.status(200).json({
            message: 'Informações do filme alteradas com sucesso'
        })
    }
    catch (error: any){
        next(error)
    }
}


export async function remove(req: Request, res: Response, next: NextFunction){
    try{
        const movieId = Number(req.params.id)

        if (isNaN(movieId)){
            const error = new Error('ID do filme inválido. Deve ser um número');
            (error as any).statusCode = 400;
            next(error);
            return;
        }
        
        const removedMovie_tmdb_id = await moviesService.remove(movieId);
        res.status(200).json({
            message: 'Filme removido do banco de dados com sucesso',
            tmdb_id: removedMovie_tmdb_id
        })
    }
    catch (error:any){
        next(error)
    }

}

export async function changePoster(req: Request, res: Response, next: NextFunction){
    try{
        const movieId = parseId(req.params.id, "ID do filme");

        if (!req.file){
            throw new HttpError(400, "Envie a imagem no campo 'poster' (multipart/form-data)");
        }

        const movie = await moviesService.setPoster(movieId, req.file.buffer);

        res.status(200).json({
            message: "Pôster do filme atualizado com sucesso",
            movie: toMovieResponse(req, movie)
        });
    }
    catch (error: any){
        next(error);
    }
}

export async function removePoster(req: Request, res: Response, next: NextFunction){
    try{
        const movie = await moviesService.removePoster(parseId(req.params.id, "ID do filme"));

        res.status(200).json({
            message: "Pôster do filme removido com sucesso",
            movie: toMovieResponse(req, movie)
        });
    }
    catch (error: any){
        next(error);
    }
}
