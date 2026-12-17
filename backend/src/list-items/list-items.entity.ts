/** Item de lista já com os dados do filme (JOIN). */
export interface ListItemRow {
    id: number;
    list_id: number;
    user_id: number;
    movie_id: number;
    position: number | null;
    created_at: Date;
    movie_title: string;
    movie_release_year: number | null;
    movie_poster_url: string | null;
}

export interface ListItemUpdate {
    movie_id?: number;
    position?: number;
}
