/** Linha de avaliação já com os dados do usuário e do filme (JOIN). */
export interface ReviewRow {
    id: number;
    user_id: number;
    movie_id: number;
    rating: number | null;
    text: string | null;
    watched_date: string | null; // YYYY-MM-DD
    created_at: Date;
    updated_at: Date;
    user_name: string;
    movie_title: string;
    movie_poster_url: string | null;
    comments_count: number;
}

export interface ReviewFilters {
    movieId?: number;
    userId?: number;
    limit: number;
    offset: number;
}

export interface ReviewUpdate {
    rating?: number;
    text?: string | null;
    watched_date?: string;
}
