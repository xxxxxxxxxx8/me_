import type { Group, Repo } from './repos.ts';

export type Status = 'draft' | 'published';
export type Fact = { label: string; value: string };

export type Post = {
  id: string;
  repo: Repo;
  slug: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  facts: Fact[];
  clearance: string;
  notes: string;
  status: Status;
  publishedOn: string | null;
  /** Goes up with every save, so two open tabs cannot overwrite each other. */
  rev: number;
  updatedAt: string;
};

/** What visitors may see. Private notes never leave the admin queries. */
export type PublicPost = Omit<Post, 'notes' | 'clearance' | 'status' | 'id' | 'rev'> & { publishedOn: string };

export type Project = {
  id: string;
  /** The address: `/projects/<slug>`. */
  slug: string;
  name: string;
  group: Group;
  summary: string;
  body: string;
  stack: string[];
  url: string;
  status: Status;
  sort: number;
};

export type Settings = {
  handle: string;
  lead: string;
  sub: string;
  about: string;
  method: { title: string; text: string; example: string }[];
  focus: { title: string; text: string; tag: string }[];
  /** The CTF team. Shown on the CTF shelf. */
  team: { name: string; text: string; url: string; results: { event: string; place: string; teams: string }[] };
  links: { label: string; url: string }[];
  /** What I am proud of, best first. Shown on the front page. */
  honors: { mark: string; title: string; text: string; url: string }[];
  arsenal: { group: string; items: string[] }[];
  /** Media id of a replacement hero picture, or empty for the built-in artwork. */
  hero: string;
};

export type Media = {
  id: string;
  name: string;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
};

export type Message = {
  id: string;
  replyTo: string;
  body: string;
  createdAt: string;
  readAt: string | null;
};
