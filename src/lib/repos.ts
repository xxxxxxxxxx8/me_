/** The shelves write-ups live on. The URL of a post is `/<repo>/<slug>`. */
export const REPOS = {
  bounty: {
    name: 'Bounty notes',
    nav: 'Bounty',
    intro: 'The bug classes I hunt for, each rebuilt in a small lab. The requests and screenshots come from the lab. Real programs are never named.',
    clearance: {
      technique: 'Technique only, no target named',
      approved: 'The program approved disclosure',
    },
  },
  cve: {
    name: 'CVE research',
    nav: 'CVEs',
    intro: 'Public vulnerabilities taken apart in a lab: the broken line, the smallest proof, and a control that shows the test is honest.',
    clearance: { public: 'The CVE is public', approved: 'The vendor approved disclosure' },
  },
  ctf: {
    name: 'CTF write-ups',
    nav: 'CTF',
    intro: 'Challenges taken apart step by step, each with a script you can run yourself.',
    clearance: { ended: 'The event is over or the room is public' },
  },
  training: {
    name: 'Training',
    nav: 'Training',
    intro: 'Practice platforms and old challenges, solved again from the start: one idea at a time, with a script that repeats it.',
    clearance: { public: 'The platform allows write-ups' },
  },
  htb: {
    name: 'Hack The Box',
    nav: 'Hack The Box',
    intro: 'Retired machines, from the first port scan to root.',
    clearance: { retired: 'The machine is retired' },
  },
} as const;

export type Repo = keyof typeof REPOS;
export const REPO_KEYS = Object.keys(REPOS) as Repo[];
export const isRepo = (v: string): v is Repo => Object.hasOwn(REPOS, v);

/** The CTF shelf is grouped by these tags. A write-up lands under the first one it carries. */
export const CATEGORIES: Record<string, string> = {
  web: 'Web', reversing: 'Reversing', forensics: 'Forensics', crypto: 'Crypto', pwn: 'Pwn', misc: 'Misc',
};

/** Projects are grouped by these, in this order. */
export const GROUPS = {
  security: 'Security tools',
  ai: 'Language models and machine learning',
  blockchain: 'Blockchain',
  systems: 'Systems and networks',
  games: 'Games and graphics',
  web: 'Web and bots',
  basics: 'First steps in C, C++ and Python',
} as const;

export type Group = keyof typeof GROUPS;
export const GROUP_KEYS = Object.keys(GROUPS) as Group[];

/** Headings the editor drops in when a new post is empty. */
export const TEMPLATES: Record<Repo, string> = {
  bounty: `## What caught my eye

## The test

## The control

Show the same request failing where it should fail.

## Impact

## How to fix it
`,
  cve: `## The broken line

## Lab setup

## Proof

## The control

## Am I affected?

## How to fix it
`,
  ctf: `## The challenge

## First look

## The way in

## Solve script

\`\`\`python title="solve.py"

\`\`\`

## What it teaches
`,
  training: `## The exercise

## The wrong line

## The way in

## How to fix it

## What it teaches
`,
  htb: `## Recon

\`\`\`console title="nmap"
$ nmap -sC -sV -oA scan 10.10.x.x
\`\`\`

## Foothold

## User

## Root

## What I learned
`,
};

/** Suggested details, so posts on the same shelf line up. */
export const FACT_LABELS: Record<Repo, string[]> = {
  bounty: ['Weakness', 'Tested on', 'Target'],
  cve: ['CVE', 'Severity', 'Affected', 'Found by', 'My part'],
  ctf: ['Event', 'Solved', 'Weakness'],
  training: ['Platform', 'Challenges', 'Weakness', 'Tools'],
  htb: ['Machine', 'System', 'Difficulty', 'Rooted'],
};
