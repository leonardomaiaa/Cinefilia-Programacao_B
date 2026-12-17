-- Usuários de exemplo
--   leonardo@example.com  | senha: admin1234 | ADMINISTRADOR
--   amigo@example.com     | senha: amigo1234 | usuário comum
INSERT INTO users (name, email, password_hash, is_admin) VALUES
('Leonardo', 'leonardo@example.com', '$2b$10$38i/2d44PbcRnwHQxk2U0O3xlDz9bQiCcPoQaFByW/dXv.3gzbD6u', TRUE),
('Amigo Teste', 'amigo@example.com', '$2b$10$hW2ZonV1tWhzqMnbjtuZdetPkn.kSHdzYVKfxoF0jvbc3uAZVeC5G', FALSE);

INSERT INTO movies (tmdb_id, title, release_year, poster_url) VALUES
(27205, 'A Origem', 2010, 'https://image.tmdb.org/t/p/w600_and_h900_face/ms1bJvwa4BJycBakQ7afcedGlwY.jpg'),
(155, 'Batman: O Cavaleiro das Trevas', 2008, 'https://image.tmdb.org/t/p/w600_and_h900_face/eC3EDsKJwv7RtWhG2aQai6d9jw5.jpg'),
(496243, 'Parasitas', 2019, 'https://image.tmdb.org/t/p/w600_and_h900_face/bik2BZjmVjeE6LOZqtuTjb4jJPQ.jpg');

INSERT INTO reviews (user_id, movie_id, rating, text, watched_date) VALUES
(1, 1, 5, 'Um dos melhores filmes que já vi.', '2026-08-01'),
(1, 2, 4, 'Ótimo, mas achei um pouco longo.', '2026-08-10'),
(2, 3, 5, 'Roteiro impecável.', '2026-08-15');

-- Comentários dentro das avaliações (qualquer usuário pode comentar a avaliação de qualquer outro)
INSERT INTO comments (review_id, user_id, text) VALUES
(1, 2, 'Concordo! Aquele final me deixou pensando por dias.'),
(2, 2, 'Eu achei o ritmo perfeito, mas entendo o seu ponto.'),
(3, 1, 'Precisava ver de novo, mas a cena do porão é inesquecível.');

-- Listas são privadas: cada uma pertence a um único usuário
INSERT INTO lists (user_id, name, description) VALUES
(1, 'Favoritos de todos os tempos', 'Filmes que eu assistiria de novo sem pensar duas vezes.'),
(2, 'Quero assistir', 'Para ver no fim de semana.');

-- Cada item pertence a uma lista E ao usuário dono dessa lista
INSERT INTO list_items (list_id, user_id, movie_id, position) VALUES
(1, 1, 1, 1),
(1, 1, 3, 2),
(2, 2, 2, 1);
