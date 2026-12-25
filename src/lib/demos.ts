/** Live parts of the site that a text can place with a ```demo block holding one of these names. */
export const DEMO_NAMES = ['language-model', 'llm-history', 'rag', 'bug-class'] as const satisfies string[];

export type DemoName = (typeof DEMO_NAMES)[number];
export const isDemo = (name: string): name is DemoName => (DEMO_NAMES as readonly string[]).includes(name);

/** A text that opens with a demo gets it across the whole page, above the text. */
export function leadDemo(body: string): { demo: DemoName | null; rest: string } {
  const match = /^\s*```demo\n([\w-]+)\n```\n/.exec(body);
  return match && isDemo(match[1]!) ? { demo: match[1], rest: body.slice(match[0].length) } : { demo: null, rest: body };
}
