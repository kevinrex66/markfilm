-- 2026-12 评分与短评（仅增量迁移，勿在线上重跑 schema_v3.sql）
-- 个人分数：启用既有 marks.rating（0–10，1 星=2 分，UI 按 5 星展示）。
-- Cinefold 分数：电影级聚合分，暂不展示，预留给后续多用户评分。
ALTER TABLE movies ADD COLUMN cinefold_rating REAL CHECK (cinefold_rating IS NULL OR (cinefold_rating >= 0 AND cinefold_rating <= 10));
-- 个人短评：调档时从豆瓣「看过」页导入，每人每片一条。
ALTER TABLE marks ADD COLUMN comment TEXT;
