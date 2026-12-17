import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import * as usersRepository from "../users/users.repository";
import { parseEmail, parsePassword, requiredString } from "../utils/validation";

export async function register(
    name: string,
    email: string,
    password: string
) {
    if (!name || !email || !password) {
        throw Object.assign(new Error("Preencha todos os campos"), {
            statusCode: 400
        });
    }

    // Validações (nome, e-mail e senha de 8 a 72 bytes)
    name = requiredString(name, "name");
    email = parseEmail(email);
    parsePassword(password);

    const existingUser = await usersRepository.findByEmail(email);

    if (existingUser) {
        throw Object.assign(new Error("E-mail já cadastrado"), {
            statusCode: 409
        });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Todo cadastro público cria um usuário comum. Administradores só são
    // promovidos por outro administrador (PUT /api/users/:id).
    return usersRepository.create(name, email, passwordHash, false);
}

export async function login(email: string, password: string) {
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
        throw Object.assign(new Error("Informe e-mail e senha"), {
            statusCode: 400
        });
    }

    email = email.trim().toLowerCase();

    const user = await usersRepository.findByEmail(email);

    if (!user) {
        throw Object.assign(new Error("E-mail ou senha incorretos"), {
            statusCode: 401
        });
    }

    const passwordMatch = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatch) {
        throw Object.assign(new Error("E-mail ou senha incorretos"), {
            statusCode: 401
        });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET não configurada");
    }

    // O token só identifica o usuário. O papel de admin é lido do banco a cada
    // requisição (ver authenticateToken), então não vai dentro do token.
    const token = jwt.sign(
        { id: user.id, email: user.email },
        secret,
        { expiresIn: "1d" }
    );

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            is_admin: user.is_admin
        },
        token
    };
}
