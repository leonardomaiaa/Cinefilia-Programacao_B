import swaggerJSDoc, { Options } from "swagger-jsdoc";
import { globSync } from "glob";

const routesFiles = globSync("./src/**/*.routes.ts", { posix: true });
const controllerFiles = globSync("./src/**/*.controller.ts", { posix: true });

const apiPaths = [...routesFiles, ...controllerFiles];

const swaggerOptions: Options = {
    definition: { 
        openapi: "3.0.3",
        info: {
            title: "API do Cinefilia",
            version: "0.4.0",
            description: "Documentação da API de backloggd-like Cinefilia",
        },
        servers: [
            {
                url: "http://localhost:3000",
                description: "Servidor Local",
            },
        ],
        tags: [
            { name: "Auth", description: "Cadastro e login" },
            { name: "Users", description: "CRUD de usuários (administradores podem gerenciar qualquer usuário)" },
            { name: "Movies", description: "Filmes (somente administradores cadastram, alteram e removem)" },
            { name: "Reviews", description: "Avaliações dos usuários sobre filmes" },
            { name: "Comments", description: "Comentários dentro das avaliações" },
            { name: "Lists", description: "Listas de filmes (privadas do próprio usuário)" },
            { name: "List items", description: "Filmes dentro das listas (privados do próprio usuário)" },
        ],
        components: {
            parameters: {
                id: {
                    in: "path",
                    name: "id",
                    required: true,
                    schema: { type: "integer" },
                    description: "ID do registro",
                },
                limit: {
                    in: "query",
                    name: "limit",
                    schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
                    description: "Quantidade máxima de registros retornados",
                },
                offset: {
                    in: "query",
                    name: "offset",
                    schema: { type: "integer", minimum: 0, default: 0 },
                    description: "Quantidade de registros a pular (paginação)",
                },
            },
            responses: {
                BadRequest: { description: "Requisição inválida (ID malformado, campo ausente ou com valor inválido)" },
                Unauthorized: { description: "Token não informado, inválido ou expirado" },
                Forbidden: { description: "O usuário autenticado não tem permissão para esta ação" },
                NotFound: { description: "Registro não encontrado" },
            },
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Coloque o token",
                },
            },
        },
    },
    apis: apiPaths, 
};

export const swaggerSpec = swaggerJSDoc(swaggerOptions);