import "server-only";
import { env } from "@/lib/core/env";
import { logger } from "@/lib/core/logger";
import { cacheGet, cacheSet } from "@/lib/core/redis";
import { TAGS } from "@/lib/core/cache";
import type { GithubRepo } from "@/lib/models";

interface ApiRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived: boolean;
  private: boolean;
  license: { spdx_id: string | null } | null;
  pushed_at: string;
}

const FALLBACK_KEY = "github:repos";
const FALLBACK_TTL = 7 * 24 * 3600;

const toRepo = (r: ApiRepo): GithubRepo => ({
  name: r.name,
  fullName: r.full_name,
  description: r.description,
  url: r.html_url,
  homepage: r.homepage || null,
  language: r.language,
  topics: r.topics ?? [],
  stars: r.stargazers_count,
  forks: r.forks_count,
  isFork: r.fork,
  isArchived: r.archived,
  license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : null,
  pushedAt: r.pushed_at,
});

/**
 * Public repositories of GITHUB_USERNAME, newest push first.
 * Cached by Next for 1h; on API failure (e.g. rate limit) the last good copy in Redis is used.
 */
export async function fetchGithubRepos(): Promise<GithubRepo[]> {
  const { GITHUB_USERNAME, GITHUB_TOKEN } = env();
  try {
    const res = await fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=pushed&type=owner`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "my-corner",
        ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
      },
      next: { revalidate: 3600, tags: [TAGS.github] },
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const repos = ((await res.json()) as ApiRepo[]).filter((r) => !r.private).map(toRepo);
    await cacheSet(FALLBACK_KEY, repos, FALLBACK_TTL);
    return repos;
  } catch (error) {
    logger.warn("github", error);
    return (await cacheGet<GithubRepo[]>(FALLBACK_KEY)) ?? [];
  }
}

/** GitHub username, for profile links. */
export const githubUsername = () => env().GITHUB_USERNAME;
