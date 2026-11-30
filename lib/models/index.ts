// Domain types shared by repositories, applications and UI.
// Dates cross the server/client boundary as ISO strings.

export type Locale = "vi" | "en";

export interface User {
  id: number;
  email: string;
  name: string;
  role: "admin";
  isActive: boolean;
  lastLoginAt: string | null;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  postCount?: number;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
  postCount?: number;
}

export type PostStatus = "draft" | "published" | "scheduled";

export interface PostSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  locale: Locale;
  status: PostStatus;
  isFeatured: boolean;
  readingMinutes: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  publishedAt: string | null;
  updatedAt: string;
  /** Shared by every translation of the same article (one post per locale). */
  translationKey: string | null;
  category: Pick<Category, "id" | "name" | "slug"> | null;
  tags: Pick<Tag, "id" | "name" | "slug">[];
}

export interface Post extends PostSummary {
  content: string;
  allowComments: boolean;
  shareCount: number;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt: string;
  /** Set when the post came from an approved guest submission; shown as the byline. */
  guestAuthorName: string | null;
}

/** Another-language version of a post. */
export interface PostTranslation {
  id: number;
  locale: Locale;
  slug: string;
  title: string;
  status: PostStatus;
}

export type SubmissionStatus = "pending" | "approved" | "rejected" | "spam";

/** Guest article waiting for (or past) admin review. */
export interface Submission {
  id: number;
  authorName: string;
  authorEmail: string;
  title: string;
  excerpt: string | null;
  content: string;
  locale: Locale;
  status: SubmissionStatus;
  reviewNote: string | null;
  postId: number | null;
  postSlug: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export type CommentStatus = "visible" | "hidden" | "spam";

export interface Comment {
  id: number;
  postId: number;
  parentId: number | null;
  authorName: string;
  content: string;
  status: CommentStatus;
  createdAt: string;
}

export interface AdminComment extends Comment {
  authorEmail: string | null;
  postTitle: string;
  postSlug: string;
}

export type ProjectKind = "project" | "library" | "tool";

export interface Project {
  id: number;
  repoFullName: string | null;
  title: string;
  descriptionVi: string | null;
  descriptionEn: string | null;
  kind: ProjectKind;
  coverUrl: string | null;
  repoUrl: string | null;
  demoUrl: string | null;
  docsUrl: string | null;
  npmPackage: string | null;
  tech: string[];
  isFeatured: boolean;
  sortOrder: number;
}

export interface DocLink {
  id: number;
  title: string;
  descriptionVi: string | null;
  descriptionEn: string | null;
  url: string;
  npmPackage: string | null;
  sortOrder: number;
  isActive: boolean;
}

export type MessageStatus = "new" | "read" | "archived" | "spam";

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  status: MessageStatus;
  createdAt: string;
}

export interface GithubRepo {
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  isFork: boolean;
  isArchived: boolean;
  license: string | null;
  pushedAt: string;
}

export interface NpmPackageInfo {
  name: string;
  version: string;
  monthlyDownloads: number | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
