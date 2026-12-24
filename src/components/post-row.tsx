import Link from 'next/link';
import type { PostCard } from '@/lib/data';
import { version } from '@/lib/site';
import { ReadMark } from './read-mark';

/** The `pacman -Ss` line: repo/name version (groups) [read]. */
export function PackageLine({ post }: { post: Pick<PostCard, 'repo' | 'slug' | 'publishedOn' | 'tags'> }) {
  return (
    <p className="pkg-line">
      <span className="pkg-repo">{post.repo}/</span><span className="pkg-name">{post.slug}</span>{' '}
      <time className="pkg-version" dateTime={post.publishedOn}>{version(post.publishedOn)}-1</time>
      {post.tags.length ? <span className="pkg-groups"> ({post.tags.join(' ')})</span> : null}
      <ReadMark id={`${post.repo}/${post.slug}`} />
    </p>
  );
}

/** The first picture of a write-up, as a slanted cut beside its title. It repeats what the title says, so screen readers skip it. */
function Cut({ src }: { src: string }) {
  const at = (width: number) => (src.startsWith('/shots/') ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src);
  return (
    <picture className="pkg-cut">
      <img src={at(640)} srcSet={`${at(640)} 1x, ${at(1080)} 2x`} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

export function PostList({ posts, level = 3 }: { posts: PostCard[]; level?: 2 | 3 }) {
  const Title = `h${level}` as const;
  return (
    <ul className="pkgs">
      {posts.map((post) => (
        <li className={`pkg${post.shot ? ' has-cut' : ''}`} key={`${post.repo}/${post.slug}`}>
          <PackageLine post={post} />
          <Title className="pkg-title"><Link href={`/${post.repo}/${post.slug}`}>{post.title}</Link></Title>
          <p className="pkg-summary">{post.summary}</p>
          {post.shot ? <Cut src={post.shot} /> : null}
        </li>
      ))}
    </ul>
  );
}
