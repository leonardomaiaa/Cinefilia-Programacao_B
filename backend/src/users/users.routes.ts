import { Router } from "express";
import { authenticateToken, requireAdmin } from "../middlewares/auth.middleware";
import * as usersController from "./users.controller";

const router = Router();

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Lista todos os usuários (somente administradores)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/limit'
 *       - $ref: '#/components/parameters/offset'
 *     responses:
 *       200:
 *         description: Lista de usuários
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get("/api/users", authenticateToken, requireAdmin, usersController.list);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Retorna um usuário (o próprio usuário ou um administrador)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Usuário encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/users/:id", authenticateToken, usersController.getById);

/**
 * @swagger
 * /api/users/{id}/stats:
 *   get:
 *     summary: Estatísticas do diário do usuário (o próprio usuário ou um administrador)
 *     description: >
 *       Calculadas no servidor a partir das avaliações: média das notas, distribuição por nota,
 *       filme favorito (maior nota; empate vai para o mais recente), avaliações por mês e
 *       tendência (média dos 3 filmes mais recentes comparada à dos anteriores; diferença
 *       acima de 0,3 = subindo/caindo; abaixo de 4 avaliações = insuficiente).
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Estatísticas calculadas
 *         content:
 *           application/json:
 *             example:
 *               total_reviews: 5
 *               average_rating: 4.2
 *               rating_distribution: { "1": 0, "2": 0, "3": 1, "4": 2, "5": 2 }
 *               favorite_movie: { id: 1, title: "A Origem", rating: 5 }
 *               reviews_per_month: [{ month: "2026-08", count: 3 }, { month: "2026-09", count: 2 }]
 *               rating_trend: "subindo"
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/users/:id/stats", authenticateToken, usersController.stats);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Atualiza um usuário (o próprio usuário ou um administrador)
 *     description: |
 *       Atualização parcial: apenas os campos enviados são alterados.
 *       - Para trocar a **própria senha**, envie também `current_password`.
 *       - Somente administradores podem alterar `is_admin`.
 *       - Não é possível remover o último administrador do sistema.
 *     tags: [Users]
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
 *                 example: "João da Silva"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "joao.novo@email.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 example: "novaSenha1234"
 *               current_password:
 *                 type: string
 *                 format: password
 *                 description: Obrigatório ao trocar a própria senha
 *               is_admin:
 *                 type: boolean
 *                 description: Somente administradores podem alterar
 *     responses:
 *       200:
 *         description: Usuário atualizado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Usuário atualizado com sucesso
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         description: E-mail já cadastrado ou tentativa de remover o último administrador
 */
router.put("/api/users/:id", authenticateToken, usersController.update);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Remove um usuário e todos os seus dados (o próprio usuário ou um administrador)
 *     description: Também remove as avaliações, comentários, listas e itens de lista do usuário. Não é possível remover o último administrador.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Usuário removido
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Usuário removido com sucesso
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         description: Tentativa de remover o último administrador
 */
router.delete("/api/users/:id", authenticateToken, usersController.remove);

export default router;
