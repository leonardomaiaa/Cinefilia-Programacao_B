import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware";
import * as listsController from "./lists.controller";

const router = Router();

/**
 * @swagger
 * /api/lists:
 *   get:
 *     summary: Lista as listas do usuário autenticado
 *     description: Listas são privadas. Cada usuário só enxerga as suas (nem administradores veem as de outros).
 *     tags: [Lists]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/limit'
 *       - $ref: '#/components/parameters/offset'
 *     responses:
 *       200:
 *         description: Listas do usuário
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/List'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/api/lists", authenticateToken, listsController.list);

/**
 * @swagger
 * /api/lists/{id}:
 *   get:
 *     summary: Retorna uma lista do usuário autenticado, com os seus filmes
 *     tags: [Lists]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Lista encontrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ListWithItems'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Lista não encontrada (ou pertence a outro usuário)
 */
router.get("/api/lists/:id", authenticateToken, listsController.getById);

/**
 * @swagger
 * /api/lists:
 *   post:
 *     summary: Cria uma lista com os filmes escolhidos pelo usuário
 *     description: O dono é sempre o usuário do token. Em `movie_ids`, a ordem enviada vira a posição dos filmes na lista.
 *     tags: [Lists]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Quero assistir"
 *               description:
 *                 type: string
 *                 example: "Para ver no fim de semana."
 *               movie_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [1, 3]
 *     responses:
 *       201:
 *         description: Lista criada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 list:
 *                   $ref: '#/components/schemas/ListWithItems'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Algum dos filmes informados não existe
 */
router.post("/api/lists", authenticateToken, listsController.create);

/**
 * @swagger
 * /api/lists/{id}:
 *   put:
 *     summary: Atualiza o nome e/ou a descrição de uma lista do usuário autenticado
 *     description: Atualização parcial. Para alterar os filmes, use os endpoints de itens da lista.
 *     tags: [Lists]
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
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Lista atualizada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 list:
 *                   $ref: '#/components/schemas/ListWithItems'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put("/api/lists/:id", authenticateToken, listsController.update);

/**
 * @swagger
 * /api/lists/{id}:
 *   delete:
 *     summary: Remove uma lista do usuário autenticado (e os seus itens)
 *     tags: [Lists]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Lista removida
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Lista removida com sucesso
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete("/api/lists/:id", authenticateToken, listsController.remove);

export default router;
