export interface ListRow {
    id: number;
    user_id: number;
    name: string;
    description: string | null;
    items_count: number;
    created_at: Date;
    updated_at: Date;
}

export interface ListUpdate {
    name?: string;
    description?: string | null;
}
