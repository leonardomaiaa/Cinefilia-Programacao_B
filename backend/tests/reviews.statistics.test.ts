import test from "node:test";
import assert from "node:assert/strict";
import { calculateStatistics } from "../src/reviews/reviews.statistics.ts";

test("calcula média e percentual de notas positivas", () => {
    assert.deepEqual(calculateStatistics({
        total: 4, movies_count: 3, rated_count: 4, rating_sum: 16, positive_count: 3,
    }), { total: 4, moviesCount: 3, average: 4, positivePercentage: 75 });
});

test("retorna valores nulos quando não há notas", () => {
    assert.deepEqual(calculateStatistics({
        total: 0, movies_count: 0, rated_count: 0, rating_sum: 0, positive_count: 0,
    }), { total: 0, moviesCount: 0, average: null, positivePercentage: null });
});

test("arredonda os resultados e ignora notas ausentes", () => {
    assert.deepEqual(calculateStatistics({
        total: 4, movies_count: 4, rated_count: 3, rating_sum: 11, positive_count: 2,
    }), { total: 4, moviesCount: 4, average: 3.67, positivePercentage: 66.67 });
});
