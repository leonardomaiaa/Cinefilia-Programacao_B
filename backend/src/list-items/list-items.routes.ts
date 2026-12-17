import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware";
import * as listItemsController from "./list-items.controller";

const router = Router();

/**
 * @swagger
 * /api/lists/{listId}/items:
 *   get:
 *     summary: Lista os filmes de uma lista do usuário autenticado
 *     description: Itens são privados. Listas de outros usuários respondem 404.
 *     tags: [List items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Itens da lista, ordenados por posição
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ListItem'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Lista não encontrada (ou pertence a outro usuário)
 */
router.get("/api/lists/:listId/items", authenticateToken, listItemsController.list);

/**
 * @swagger
 * /api/lists/{listId}/items:
 *   post:
 *     summary: Adiciona um filme a uma lista do usuário autenticado
 *     description: O item fica vinculado à lista e ao usuário dono dela. Sem `position`, o filme entra no fim da lista. Com `position`, ele entra exatamente ali e os demais se ajustam (posição maior que o tamanho da lista = fim). As posições são sempre 1..n, sem buracos.
 *     tags: [List items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - movie_id
 *             properties:
 *               movie_id:
 *                 type: integer
 *                 example: 2
 *               position:
 *                 type: integer
 *                 minimum: 1
 *                 example: 3
 *     responses:
 *       201:
 *         description: Filme adicionado à lista
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 item:
 *                   $ref: '#/components/schemas/ListItem'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: Lista ou filme não encontrado
 *       409:
 *         description: O filme já está na lista
 */
router.post("/api/lists/:listId/items", authenticateToken, listItemsController.create);

/**
 * @swagger
 * /api/lists/{listId}/items/{itemId}:
 *   get:
 *     summary: Retorna um item de uma lista do usuário autenticado
 *     tags: [List items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Item encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ListItem'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/lists/:listId/items/:itemId", authenticateToken, listItemsController.getById);

/**
 * @swagger
 * /api/lists/{listId}/items/{itemId}:
 *   put:
 *     summary: Atualiza um item (troca o filme e/ou a posição)
 *     description: Atualização parcial. Apenas os campos enviados são alterados. Ao mudar a `position`, o item vai exatamente para ela e os demais se ajustam (posição maior que o tamanho da lista = fim). As posições são sempre 1..n, sem buracos.
 *     tags: [List items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               movie_id:
 *                 type: integer
 *               position:
 *                 type: integer
 *                 minimum: 1
 *     responses:
 *       200:
 *         description: Item atualizado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 item:
 *                   $ref: '#/components/schemas/ListItem'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         description: O filme já está na lista
 */
router.put("/api/lists/:listId/items/:itemId", authenticateToken, listItemsController.update);

/**
 * @swagger
 * /api/lists/{listId}/items/{itemId}:
 *   delete:
 *     summary: Remove um filme de uma lista do usuário autenticado
 *     tags: [List items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Item removido
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Filme removido da lista com sucesso
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete("/api/lists/:listId/items/:itemId", authenticateToken, listItemsController.remove);

export default router;
