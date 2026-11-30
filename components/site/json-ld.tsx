import type { Post } from "@/lib/models";
import type { SiteContent } from "@/lib/models/settings";
import { absoluteUrl, GITHUB_URL } from "@/lib/site";

function JsonLd({ data }: { data: object }) {
  // `<` is escaped so user content can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const person = (site: SiteContent) => ({
  "@type": "Person",
  name: site.profile.name,
  url: absoluteUrl("/"),
  jobTitle: site.profile.headline || undefined,
  description: site.profile.intro || undefined,
  image: site.contact.avatarUrl ? absoluteUrl(site.contact.avatarUrl) : undefined,
  sameAs: [GITHUB_URL, ...site.contact.socials.map((s) => s.url)].filter((v, i, a) => a.indexOf(v) === i),
});

export function PersonJsonLd({ site }: { site: SiteContent }) {
  return <JsonLd data={{ "@context": "https://schema.org", ...person(site) }} />;
}

/** About page: tells search engines the page is *about* this person (entity for name searches). */
export function ProfilePageJsonLd({ site, url }: { site: SiteContent; url: string }) {
  return <JsonLd data={{ "@context": "https://schema.org", "@type": "ProfilePage", url, mainEntity: person(site) }} />;
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; url: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
      }}
    />
  );
}

export function ArticleJsonLd({ post, authorName, authorIsOwner, url }: { post: Post; authorName: string; authorIsOwner: boolean; url: string }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.seoDescription ?? post.excerpt ?? undefined,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        inLanguage: post.locale,
        image: post.coverImageUrl ? absoluteUrl(post.coverImageUrl) : undefined,
        // Guest authors have no profile page on this site, so no url.
        author: { "@type": "Person", name: authorName, url: authorIsOwner ? absoluteUrl("/") : undefined },
        mainEntityOfPage: url,
        keywords: post.tags.map((t) => t.name).join(", ") || undefined,
      }}
    />
  );
}
