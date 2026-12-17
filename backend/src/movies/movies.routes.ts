import { Router } from "express";
import { authenticateToken, requireAdmin } from "../middlewares/auth.middleware";
import { uploadPoster } from "../middlewares/upload.middleware";
import * as moviesController from "./movies.controller";

const router = Router();

/**
 * @swagger
 * /api/movies:
 *   get:
 *     summary: Retorna todos os filmes na API
 *     tags:
 *       - Movies
 *     responses:
 *       200:
 *         description: Lista de filmes retornada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Movie'
 */
router.get("/api/movies", moviesController.getAll);

/**
 * @swagger
 * /api/movies/{id}:
 *   get:
 *     summary: Retorna um filme específico da API
 *     tags:
 *       - Movies
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do filme a ser retornado
 *     responses:
 *       200:
 *         description: Filme retornado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       400:
 *         description: ID informado não é um número
 *       404:
 *         description: ID não existe no banco de dados
 */
router.get("/api/movies/:id", moviesController.getById);

/**
 * @swagger
 * /api/movies:
 *   post:
 *     summary: Adiciona um filme no banco de dados (somente administradores)
 *     description: O pôster é opcional. Envie um link em `poster_url` ou, depois, use `PUT /api/movies/{id}/poster` para enviar uma imagem.
 *     tags:
 *       - Movies
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - tmdb_id
 *               - title
 *               - release_year
 *             properties:
 *               tmdb_id:
 *                 type: integer
 *                 description: ID do filme na API do TMDB
 *               title:
 *                 type: string
 *                 description: Título do filme
 *               release_year:
 *                 type: integer
 *                 description: Ano de lançamento do filme
 *               poster_url:
 *                 type: string
 *                 description: Link http(s) da imagem do pôster (opcional)
 *     responses:
 *       201:
 *         description: Filme criado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       400:
 *         description: Campos obrigatórios ausentes ou inválidos
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: O usuário autenticado não é administrador
 *       409:
 *         description: Filme já existe dentro na API (tmdb_id já está na API)
 */
router.post("/api/movies", authenticateToken, requireAdmin, moviesController.create);

/**
 * @swagger
 * /api/movies/{id}:
 *   put:
 *     summary: Altera as informações de um filme existente (somente administradores)
 *     description: Se `poster_url` não for enviado, o pôster atual é mantido.
 *     tags:
 *       - Movies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do filme a ser atualizado
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - tmdb_id
 *               - title
 *               - release_year
 *             properties:
 *               tmdb_id:
 *                 type: integer
 *                 description: ID do filme na API do TMDB
 *               title:
 *                 type: string
 *                 description: Título do filme
 *               release_year:
 *                 type: integer
 *                 description: Ano de lançamento do filme
 *               poster_url:
 *                 type: string
 *                 description: Link http(s) da imagem do pôster (opcional)
 *     responses:
 *       200:
 *         description: Informações do filme alteradas com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Informações do filme alteradas com sucesso
 *       400:
 *         description: ID do filme inválido ou campos obrigatórios ausentes
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: O usuário autenticado não é administrador
 *       404:
 *         description: ID não existe no banco de dados
 */
router.put("/api/movies/:id", authenticateToken, requireAdmin, moviesController.change);

/**
 * @swagger
 * /api/movies/{id}:
 *   delete:
 *     summary: Remove um filme do banco de dados (somente administradores)
 *     description: Também remove as avaliações, itens de lista e a imagem enviada desse filme.
 *     tags:
 *       - Movies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do filme a ser removido
 *     responses:
 *       200:
 *         description: Filme removido com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Filme removido do banco de dados com sucesso
 *                 tmdb_id:
 *                   type: integer
 *                   example: 550
 *       400:
 *         description: ID do filme inválido. Deve ser um número
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: O usuário autenticado não é administrador
 *       404:
 *         description: ID não existe no banco de dados
 */
router.delete("/api/movies/:id", authenticateToken, requireAdmin, moviesController.remove);

/**
 * @swagger
 * /api/movies/{id}/poster:
 *   put:
 *     summary: Envia a imagem do pôster de um filme (somente administradores)
 *     description: |
 *       Envie o arquivo como `multipart/form-data` no campo `poster` (JPEG, PNG ou WebP, até 5 MB).
 *       O tipo é conferido pelo conteúdo do arquivo. A imagem anterior, se tiver sido enviada pela API, é apagada.
 *       Depois do envio, `poster_url` do filme passa a apontar para a imagem (URL completa, servida em `/uploads/...`).
 *     tags:
 *       - Movies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - poster
 *             properties:
 *               poster:
 *                 type: string
 *                 format: binary
 *                 description: Arquivo de imagem (JPEG, PNG ou WebP)
 *     responses:
 *       200:
 *         description: Pôster atualizado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 movie:
 *                   $ref: '#/components/schemas/Movie'
 *       400:
 *         description: ID inválido, arquivo ausente ou formato de imagem não suportado
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       413:
 *         description: Imagem maior que 5 MB
 */
router.put("/api/movies/:id/poster", authenticateToken, requireAdmin, uploadPoster, moviesController.changePoster);

/**
 * @swagger
 * /api/movies/{id}/poster:
 *   delete:
 *     summary: Remove o pôster de um filme (somente administradores)
 *     tags:
 *       - Movies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Pôster removido (`poster_url` volta a ser null)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 movie:
 *                   $ref: '#/components/schemas/Movie'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete("/api/movies/:id/poster", authenticateToken, requireAdmin, moviesController.removePoster);

export default router;