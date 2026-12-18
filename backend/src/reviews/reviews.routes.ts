import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware";
import * as reviewsController from "./reviews.controller";

const router = Router();

/**
 * @swagger
 * /api/reviews:
 *   get:
 *     summary: Lista avaliações (públicas), da mais recente para a mais antiga
 *     tags: [Reviews]
 *     parameters:
 *       - in: query
 *         name: movie_id
 *         schema:
 *           type: integer
 *         description: Filtra pelas avaliações de um filme
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *         description: Filtra pelas avaliações de um usuário (diário do usuário)
 *       - $ref: '#/components/parameters/limit'
 *       - $ref: '#/components/parameters/offset'
 *     responses:
 *       200:
 *         description: Lista de avaliações
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Review'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 */
router.get("/api/reviews", reviewsController.list);

/**
 * @swagger
 * /api/reviews/statistics:
 *   get:
 *     summary: Calcula as estatísticas do diário do usuário autenticado
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Total de avaliações, filmes distintos, média e percentual de notas 4 ou 5
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total:
 *                   type: integer
 *                 moviesCount:
 *                   type: integer
 *                 average:
 *                   type: number
 *                   nullable: true
 *                 positivePercentage:
 *                   type: number
 *                   nullable: true
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/api/reviews/statistics", authenticateToken, reviewsController.statistics);

/**
 * @swagger
 * /api/reviews/{id}:
 *   get:
 *     summary: Retorna uma avaliação
 *     tags: [Reviews]
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Avaliação encontrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Review'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/reviews/:id", reviewsController.getById);

/**
 * @swagger
 * /api/reviews:
 *   post:
 *     summary: Cria uma avaliação do usuário autenticado para um filme
 *     description: O autor é sempre o usuário do token. Se `watched_date` não for enviada, usa a data de hoje.
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - movie_id
 *               - rating
 *             properties:
 *               movie_id:
 *                 type: integer
 *                 example: 1
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 5
 *               text:
 *                 type: string
 *                 example: "Um dos melhores filmes que já vi."
 *               watched_date:
 *                 type: string
 *                 format: date
 *                 example: "2026-08-01"
 *     responses:
 *       201:
 *         description: Avaliação criada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 review:
 *                   $ref: '#/components/schemas/Review'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Filme não encontrado
 */
router.post("/api/reviews", authenticateToken, reviewsController.create);

/**
 * @swagger
 * /api/reviews/{id}:
 *   put:
 *     summary: Atualiza uma avaliação (somente o autor)
 *     description: Atualização parcial. Apenas os campos enviados são alterados. Nem administradores editam avaliações de outros usuários (eles podem apenas removê-las).
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *               text:
 *                 type: string
 *                 nullable: true
 *               watched_date:
 *                 type: string
 *                 format: date
 *     responses:
 *       200:
 *         description: Avaliação atualizada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 review:
 *                   $ref: '#/components/schemas/Review'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put("/api/reviews/:id", authenticateToken, reviewsController.update);

/**
 * @swagger
 * /api/reviews/{id}:
 *   delete:
 *     summary: Remove uma avaliação (o autor ou qualquer administrador)
 *     description: Também remove os comentários da avaliação.
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Avaliação removida
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Avaliação removida com sucesso
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete("/api/reviews/:id", authenticateToken, reviewsController.remove);

export default router;
