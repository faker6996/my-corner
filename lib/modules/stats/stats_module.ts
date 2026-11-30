import "server-only";
import { sqlOne } from "@/lib/core/db";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";

export interface DashboardStats {
  publishedPosts: number;
  draftPosts: number;
  scheduledPosts: number;
  totalViews: number;
  totalLikes: number;
  commentsLast7Days: number;
  newMessages: number;
  missingContent: string[];
}

export const statsApp = {
  async dashboard(): Promise<DashboardStats> {
    const [row, missingContent] = await Promise.all([
      sqlOne<Record<string, string>>(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'published' AND deleted_at IS NULL) AS published,
          COUNT(*) FILTER (WHERE status = 'draft' AND deleted_at IS NULL) AS drafts,
          COUNT(*) FILTER (WHERE status = 'scheduled' AND deleted_at IS NULL) AS scheduled,
          COALESCE(SUM(view_count) FILTER (WHERE deleted_at IS NULL), 0) AS views,
          COALESCE(SUM(like_count) FILTER (WHERE deleted_at IS NULL), 0) AS likes,
          (SELECT COUNT(*) FROM comments WHERE created_at > NOW() - INTERVAL '7 days') AS comments7,
          (SELECT COUNT(*) FROM contact_messages WHERE status = 'new') AS messages
        FROM posts`),
      settingsApp.missing(),
    ]);
    return {
      publishedPosts: Number(row?.published ?? 0),
      draftPosts: Number(row?.drafts ?? 0),
      scheduledPosts: Number(row?.scheduled ?? 0),
      totalViews: Number(row?.views ?? 0),
      totalLikes: Number(row?.likes ?? 0),
      commentsLast7Days: Number(row?.comments7 ?? 0),
      newMessages: Number(row?.messages ?? 0),
      missingContent,
    };
  },
};
