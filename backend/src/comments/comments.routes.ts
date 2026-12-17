import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware";
import * as commentsController from "./comments.controller";

const router = Router();

/**
 * @swagger
 * /api/reviews/{reviewId}/comments:
 *   get:
 *     summary: Lista os comentários de uma avaliação (do mais antigo para o mais novo)
 *     tags: [Comments]
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID da avaliação
 *       - $ref: '#/components/parameters/limit'
 *       - $ref: '#/components/parameters/offset'
 *     responses:
 *       200:
 *         description: Lista de comentários
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Comment'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         description: Avaliação não encontrada
 */
router.get("/api/reviews/:reviewId/comments", commentsController.listByReview);

/**
 * @swagger
 * /api/reviews/{reviewId}/comments:
 *   post:
 *     summary: Comenta uma avaliação (qualquer usuário autenticado, em qualquer avaliação)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID da avaliação
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 maxLength: 2000
 *                 example: "Concordo! Aquele final me deixou pensando por dias."
 *     responses:
 *       201:
 *         description: Comentário criado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 comment:
 *                   $ref: '#/components/schemas/Comment'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Avaliação não encontrada
 */
router.post("/api/reviews/:reviewId/comments", authenticateToken, commentsController.create);

/**
 * @swagger
 * /api/comments/{id}:
 *   get:
 *     summary: Retorna um comentário
 *     tags: [Comments]
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Comentário encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Comment'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/comments/:id", commentsController.getById);

/**
 * @swagger
 * /api/comments/{id}:
 *   put:
 *     summary: Edita um comentário (somente o autor)
 *     tags: [Comments]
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
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 maxLength: 2000
 *     responses:
 *       200:
 *         description: Comentário atualizado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 comment:
 *                   $ref: '#/components/schemas/Comment'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put("/api/comments/:id", authenticateToken, commentsController.update);

/**
 * @swagger
 * /api/comments/{id}:
 *   delete:
 *     summary: Remove um comentário (o autor ou um administrador)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Comentário removido
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Comentário removido com sucesso
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete("/api/comments/:id", authenticateToken, commentsController.remove);

export default router;
