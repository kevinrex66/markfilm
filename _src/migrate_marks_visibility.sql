-- 2026-12 记录可见性（仅增量迁移，勿在线上重跑 schema_v3.sql）
-- 三档：public（所有人）/ followers（仅关注者）/ private（仅自己）；历史记录缺省 public。
ALTER TABLE marks ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','followers','private'));
