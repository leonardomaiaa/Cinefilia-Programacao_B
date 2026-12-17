export interface User {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    created_at: Date;
    updated_at: Date;
}

/** Só deve ser usado dentro do backend (nunca devolvido nas respostas). */
export interface UserWithPassword extends User {
    password_hash: string;
}

/** Dados do usuário autenticado, carregados do banco a cada requisição. */
export interface AuthUser {
    id: number;
    email: string;
    is_admin: boolean;
}

export interface UserUpdate {
    name?: string;
    email?: string;
    password_hash?: string;
    is_admin?: boolean;
}
