import "server-only";
import { parse } from "node-html-parser";
import { invalidate, TAGS } from "@/lib/core/cache";
import { transaction } from "@/lib/core/db";
import { env } from "@/lib/core/env";
import { sendMail } from "@/lib/core/mail";
import { renderArticle, sanitizeArticleHtml } from "@/lib/content/render";
import { stripHtml } from "@/lib/content/text";
import { AppError, conflict, notFound } from "@/lib/http/errors";
import type { Paginated, Submission } from "@/lib/models";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { absoluteUrl } from "@/lib/site";
import { submissionRepo } from "../repositories/submission_repo";
import type { SubmissionInput, SubmissionReview, SubmissionsQuery } from "../schemas";

const MIN_TEXT_LENGTH = 300;
const MAX_IMAGES = 8;

/**
 * Guest HTML gets the normal article sanitiser, plus: images must be files uploaded here
 * (no remote hotlinks or tracking pixels, no data: URIs) and at most MAX_IMAGES of them.
 */
function cleanGuestHtml(html: string): string {
  const root = parse(sanitizeArticleHtml(html));
  root.querySelectorAll("img").forEach((img, index) => {
    const src = img.getAttribute("src") ?? "";
    if (!/^\/uploads\/[\w./-]+$/.test(src) || index >= MAX_IMAGES) {
      const parent = img.parentNode;
      img.remove();
      // Don't leave the editor's empty <p> wrapper behind.
      if (parent?.tagName === "P" && !parent.textContent.trim() && parent.childNodes.length === 0) parent.remove();
    }
  });
  return root.toString();
}

async function notifyAdmin(submission: { id: number; title: string; authorName: string; authorEmail: string; locale: string }) {
  const to = env().CONTACT_TO_EMAIL;
  if (!to) return;
  await sendMail({
    to,
    replyTo: submission.authorEmail,
    subject: `[my-corner] Bài chờ duyệt: ${submission.title}`,
    text: [
      `${submission.authorName} <${submission.authorEmail}> vừa gửi một bài (${submission.locale}).`,
      "",
      submission.title,
      "",
      `Duyệt tại: ${absoluteUrl("/vi/admin/submissions")}`,
    ].join("\n"),
  });
}

async function notifyAuthor(submission: Submission, outcome: { approvedSlug: string } | { rejectedNote: string | null }) {
  const vi = submission.locale === "vi";
  if ("approvedSlug" in outcome) {
    const url = absoluteUrl(`/${submission.locale}/blog/${outcome.approvedSlug}`);
    await sendMail({
      to: submission.authorEmail,
      subject: vi ? `Bài "${submission.title}" đã được đăng` : `"${submission.title}" is now published`,
      text: vi
        ? `Chào ${submission.authorName},\n\nBài viết của bạn đã được duyệt và đăng tại:\n${url}\n\nCảm ơn bạn đã chia sẻ!`
        : `Hi ${submission.authorName},\n\nYour article has been approved and is live at:\n${url}\n\nThanks for sharing!`,
    });
    return;
  }
  const note = outcome.rejectedNote;
  await sendMail({
    to: submission.authorEmail,
    subject: vi ? `Về bài "${submission.title}"` : `About "${submission.title}"`,
    text: vi
      ? `Chào ${submission.authorName},\n\nCảm ơn bạn đã gửi bài. Lần này bài chưa được đăng.${note ? `\n\nGhi chú: ${note}` : ""}\n\nBạn có thể chỉnh sửa và gửi lại bất cứ lúc nào.`
      : `Hi ${submission.authorName},\n\nThanks for sending your article. It wasn't published this time.${note ? `\n\nNote: ${note}` : ""}\n\nFeel free to revise it and send it again.`,
  });
}

export const submissionApp = {
  /** Store a guest article as pending and tell the admin. Nothing becomes public here. */
  async submit(input: SubmissionInput, visitorHash: string): Promise<{ id: number }> {
    const content = cleanGuestHtml(input.content);
    if (stripHtml(content).length < MIN_TEXT_LENGTH) {
      throw new AppError("VALIDATION", "Article is too short", [{ path: "content", message: `At least ${MIN_TEXT_LENGTH} characters` }]);
    }
    const data = {
      authorName: input.authorName,
      authorEmail: input.authorEmail,
      title: input.title,
      excerpt: input.excerpt,
      content,
      locale: input.locale,
    };
    const id = await submissionRepo.insert(data, visitorHash);
    await notifyAdmin({ id, ...data });
    return { id };
  },

  list: (filter: SubmissionsQuery): Promise<Paginated<Submission>> => submissionRepo.list(filter),

  /** Submission plus its rendered preview (same pipeline as a published article). */
  async getForReview(id: number): Promise<Submission & { previewHtml: string }> {
    const submission = await submissionRepo.findById(id);
    if (!submission) throw notFound("Submission not found");
    return { ...submission, previewHtml: renderArticle(submission.content, { figureLabel: submission.locale === "vi" ? "Hình" : "Figure" }).html };
  },

  async review(id: number, review: SubmissionReview, adminId: number): Promise<Submission> {
    const submission = await submissionRepo.findById(id);
    if (!submission) throw notFound("Submission not found");

    if (review.action === "approve") {
      const post = await transaction(async (db) => {
        if (!(await submissionRepo.lockPending(id, db))) throw conflict("Submission was already reviewed");
        const created = await postApp.createGuestPost(
          {
            title: submission.title,
            excerpt: submission.excerpt,
            content: submission.content,
            locale: submission.locale,
            categoryId: review.categoryId,
            authorName: submission.authorName,
          },
          adminId,
          db,
        );
        await submissionRepo.setReviewed(id, "approved", { postId: created.id }, db);
        return created;
      });
      invalidate(TAGS.posts);
      await notifyAuthor(submission, { approvedSlug: post.slug });
    } else if (review.action === "reject") {
      if (submission.status !== "pending") throw conflict("Submission was already reviewed");
      await submissionRepo.setReviewed(id, "rejected", { note: review.note });
      await notifyAuthor(submission, { rejectedNote: review.note });
    } else {
      // Spam gets no email: replying would confirm the address works.
      await submissionRepo.setReviewed(id, "spam", {});
    }

    return (await submissionRepo.findById(id))!;
  },

  async remove(id: number): Promise<void> {
    if (!(await submissionRepo.remove(id))) throw notFound("Submission not found");
  },
};
