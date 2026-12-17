import type { AuthUser } from "../users/users.entity";

declare global {
    namespace Express {
        interface Request {
            /** Preenchido pelo middleware authenticateToken */
            user?: AuthUser;
        }
    }
}

export {};
