/** Comentário já com o nome do autor (JOIN). */
export interface CommentRow {
    id: number;
    review_id: number;
    user_id: number;
    user_name: string;
    text: string;
    created_at: Date;
    updated_at: Date;
}
