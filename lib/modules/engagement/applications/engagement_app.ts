import "server-only";
import { invalidate, TAGS } from "@/lib/core/cache";
import { AppError, badRequest, notFound } from "@/lib/http/errors";
import type { CommentStatus } from "@/lib/models";
import { postRepo } from "@/lib/modules/posts/repositories/post_repo";
import { engagementRepo } from "../repositories/engagement_repo";
import type { CommentInput } from "../schemas";

const MAX_LINKS = 2;

async function requirePublicPost(postId: number) {
  const post = await postRepo.isPublicAndOpen(postId);
  if (!post) throw notFound("Post not found");
  return post;
}

export const engagementApp = {
  async comments(postId: number) {
    await requirePublicPost(postId);
    return engagementRepo.visibleComments(postId);
  },

  /**
   * Guest comments are published immediately. Messages with many links are
   * quarantined as spam for the admin to review instead of being shown.
   */
  async addComment(postId: number, input: CommentInput, visitorHash: string) {
    const post = await requirePublicPost(postId);
    if (!post.allowComments) throw new AppError("FORBIDDEN", "Comments are closed for this post");
    if (input.parentId && !(await engagementRepo.commentBelongsToPost(input.parentId, postId))) throw badRequest("Invalid parent comment");

    const links = input.content.match(/https?:\/\//gi)?.length ?? 0;
    const status: CommentStatus = links > MAX_LINKS ? "spam" : "visible";
    const comment = await engagementRepo.insertComment({
      postId,
      parentId: input.parentId,
      authorName: input.authorName,
      authorEmail: input.authorEmail,
      content: input.content,
      status,
      visitorHash,
    });
    invalidate(TAGS.posts);
    return comment;
  },

  async toggleLike(postId: number, visitorHash: string) {
    await requirePublicPost(postId);
    return engagementRepo.toggleLike(postId, visitorHash);
  },

  likeState: (postId: number, visitorHash: string) => engagementRepo.likeState(postId, visitorHash),

  async share(postId: number, platform: string) {
    await requirePublicPost(postId);
    await engagementRepo.recordShare(postId, platform);
  },

  // ---- Admin moderation --------------------------------------------------------

  adminComments: engagementRepo.adminComments,

  async setCommentStatus(id: number, status: CommentStatus) {
    if ((await engagementRepo.setCommentStatus(id, status)) === null) throw notFound("Comment not found");
    invalidate(TAGS.posts);
  },

  async deleteComment(id: number) {
    if ((await engagementRepo.deleteComment(id)) === null) throw notFound("Comment not found");
    invalidate(TAGS.posts);
  },
};
