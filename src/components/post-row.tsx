import Link from 'next/link';
import type { PostCard } from '@/lib/data';
import { version } from '@/lib/site';
import { ReadMark } from './read-mark';
import { Thumb } from './thumb';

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

export function PostList({ posts, level = 3 }: { posts: PostCard[]; level?: 2 | 3 }) {
  const Title = `h${level}` as const;
  return (
    <ul className="pkgs">
      {posts.map((post) => (
        <li className={`pkg${post.shot ? ' has-cut' : ''}`} key={`${post.repo}/${post.slug}`}>
          <PackageLine post={post} />
          <Title className="pkg-title"><Link href={`/${post.repo}/${post.slug}`}>{post.title}</Link></Title>
          <p className="pkg-summary">{post.summary}</p>
          {post.shot ? <Thumb src={post.shot} className="pkg-cut" /> : null}
        </li>
      ))}
    </ul>
  );
}
