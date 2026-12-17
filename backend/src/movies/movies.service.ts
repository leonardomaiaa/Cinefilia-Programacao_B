import { Movie, MovieProps } from "./movies.entity";
import * as moviesRepository from "./movies.repository";
import { HttpError } from "../errors/httpError";
import { deletePosterIfLocal, detectImageType, savePoster } from "../storage/storage";

export async function listAll() {
    return moviesRepository.findAll();
}

export async function getById(id: number){
    const movie = await moviesRepository.getById(id);
    if (!movie) {
        const error = new Error("ID do filme não existente no banco de dados");
        (error as any).statusCode = 404;
        throw error;
    }
    return movie;
}

export async function create(props: MovieProps) {
    const newMovie = new Movie(props);
    const result = await moviesRepository.save(newMovie);

    if (!result){
        const error = new Error('Filme já existe dentro do banco de dados');
        (error as any).statusCode = 409
        throw error;
    }

    return result;
}

export async function change(id: number, props: MovieProps){
    const current = await getById(id);
    const tempMovie = new Movie(props)
    const changedMovie = await moviesRepository.change(id, tempMovie)

    if (!changedMovie){
        const error = new Error('ID do filme não existente no banco de dados');
        (error as any).statusCode = 404
        throw error;
    }

    // Se o pôster foi trocado por outra URL, o arquivo enviado antes deixa de ser usado
    if (props.poster_url && props.poster_url !== current.poster_url) {
        await deletePosterIfLocal(current.poster_url);
    }

    return changedMovie;

}


export async function remove(id: number){
    const current = await getById(id);
    const tmdb_id = await moviesRepository.remove(id)
    if (!tmdb_id){
        const error = new Error('ID do filme não existente no banco de dados');
        (error as any).statusCode = 404
        throw error;
    }

    await deletePosterIfLocal(current.poster_url);

    return tmdb_id;
}

/** Salva a imagem enviada como pôster do filme (substitui o pôster anterior). */
export async function setPoster(id: number, file: Buffer) {
    const current = await getById(id);

    // Confere o conteúdo real do arquivo; o tipo declarado pelo cliente não é confiável
    const type = detectImageType(file);

    if (!type) {
        throw new HttpError(400, "Formato de imagem inválido. Envie um arquivo JPEG, PNG ou WebP");
    }

    const posterPath = await savePoster(file, type);

    try {
        await moviesRepository.setPoster(id, posterPath);
    } catch (error) {
        await deletePosterIfLocal(posterPath);
        throw error;
    }

    await deletePosterIfLocal(current.poster_url);

    return getById(id);
}

/** Remove o pôster do filme (apaga o arquivo se era um upload local). */
export async function removePoster(id: number) {
    const current = await getById(id);

    await moviesRepository.setPoster(id, null);
    await deletePosterIfLocal(current.poster_url);

    return getById(id);
}
