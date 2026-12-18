export interface User {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
}

export interface Movie {
  id: number;
  tmdb_id: number;
  title: string;
  release_year: number | null;
  poster_url: string | null;
}

export interface Review {
  id: number;
  user_id: number;
  movie_id: number;
  rating: number | null;
  text: string | null;
  watched_date: string | null; // YYYY-MM-DD
  comments_count: number;
  user: { id: number; name: string };
  movie: { id: number; title: string; poster_url: string | null };
}

export interface Comment {
  id: number;
  review_id: number;
  user_id: number;
  text: string;
  user: { id: number; name: string };
}

export interface MovieList {
  id: number;
  name: string;
  description: string | null;
  items_count: number;
}

export interface ListItem {
  id: number;
  list_id: number;
  movie_id: number;
  position: number | null;
  movie: { id: number; title: string; release_year: number | null; poster_url: string | null };
}

export interface ListWithItems extends MovieList {
  items: ListItem[];
}

export type RatingTrend = "subindo" | "caindo" | "estável" | "insuficiente";

export interface UserStats {
  total_reviews: number;
  average_rating: number | null;
  rating_distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
  favorite_movie: { id: number; title: string; rating: number } | null;
  reviews_per_month: { month: string; count: number }[];
  rating_trend: RatingTrend;
}

export interface LoginResponse {
  token: string;
  user: User;
}
