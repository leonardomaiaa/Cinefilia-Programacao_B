import "dotenv/config";
import express from "express";
import moviesRoutes from "./movies/movies.routes";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger";
import { errorHandler } from "./errors/errorHandler";
import { loadConfig } from "./config";
import authRoutes from "./auth/auth.routes";
import usersRoutes from "./users/users.routes";
import reviewsRoutes from "./reviews/reviews.routes";
import commentsRoutes from "./comments/comments.routes";
import listsRoutes from "./lists/lists.routes";
import listItemsRoutes from "./list-items/list-items.routes";
import { UPLOADS_DIR, UPLOADS_URL_PREFIX, ensureUploadsDir } from "./storage/storage";

const config = loadConfig();
const app = express();

app.use(express.json());
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

// Imagens enviadas (pôsteres dos filmes).
// nosniff impede o navegador de "adivinhar" o tipo do arquivo.
app.use(
    UPLOADS_URL_PREFIX,
    express.static(UPLOADS_DIR, {
        fallthrough: false,
        setHeaders: (res) => {
            res.setHeader("X-Content-Type-Options", "nosniff");
        },
    })
);

app.use(authRoutes);
app.use(usersRoutes);
app.use(moviesRoutes);
app.use(reviewsRoutes);
app.use(commentsRoutes);
app.use(listsRoutes);
app.use(listItemsRoutes);
app.use(errorHandler);

ensureUploadsDir().then(() => {
    app.listen(config.port, () => {
        console.log(`Servidor rodando em http://localhost:${config.port}`);
    });
});
