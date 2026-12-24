import 'server-only';
import { toJsxRuntime } from 'hast-util-to-jsx-runtime';
import type { ReactNode } from 'react';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { CopyButton } from '@/components/copy-button';
import { Demo } from '@/components/demos';
import { SmartLink } from '@/components/smart-link';
import { highlight } from './highlight.ts';
import { markdownTree, type TocEntry } from './markdown-tree.ts';

/** Markdown to React elements. No step produces an HTML string, so there is nothing to inject into. */
export async function renderMarkdown(source: string, about = ''): Promise<{ content: ReactNode; toc: TocEntry[] }> {
  const { tree, toc } = await markdownTree(source, highlight, about);
  const content = toJsxRuntime(tree, {
    Fragment, jsx: jsx as never, jsxs: jsxs as never,
    tableCellAlignToStyle: false, // it would write inline styles, which the content policy blocks
    components: { a: SmartLink, 'copy-button': CopyButton, 'live-demo': Demo } as never,
  });
  return { content, toc };
}
