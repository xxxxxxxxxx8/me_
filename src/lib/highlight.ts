import 'server-only';
import type { Element, ElementContent } from 'hast';
import { createHighlighterCore, type HighlighterCore, type ThemeRegistrationRaw } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

/**
 * Colours here are placeholders that map to class names. The real colours live in
 * CSS, so highlighted code needs no inline styles and the strict CSP stays intact.
 */
const CLASS: Record<string, string> = {
  '#000001': 'tk-comment', '#000002': 'tk-key', '#000003': 'tk-string', '#000004': 'tk-call',
  '#000005': 'tk-value', '#000006': 'tk-name', '#000007': 'tk-add', '#000008': 'tk-del',
};
const rule = (color: string, ...scope: string[]) => ({ scope, settings: { foreground: color } });

const theme: ThemeRegistrationRaw = {
  name: 'classes',
  type: 'dark',
  colors: { 'editor.foreground': '#ffffff', 'editor.background': '#000000' },
  settings: [
    { settings: { foreground: '#ffffff', background: '#000000' } },
    rule('#000001', 'comment', 'punctuation.definition.comment', 'meta.separator'),
    rule('#000002', 'keyword', 'storage', 'keyword.other.http', 'keyword.control', 'keyword.operator.expression'),
    rule('#000003', 'string', 'punctuation.definition.string', 'string.unquoted.argument'),
    rule('#000004', 'entity.name.function', 'support.function', 'meta.function-call.generic', 'entity.name.command'),
    rule('#000005', 'constant', 'variable.language', 'constant.numeric'),
    rule('#000006', 'entity.other.attribute-name', 'entity.name.tag', 'support.type.property-name', 'entity.name.type', 'support.class', 'variable.other.http', 'entity.other.http'),
    rule('#000007', 'markup.inserted'),
    rule('#000008', 'markup.deleted'),
  ],
};

let ready: Promise<HighlighterCore> | undefined;
const highlighter = () =>
  (ready ??= createHighlighterCore({
    themes: [theme],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
    langs: [
      import('shiki/langs/bash.mjs'), import('shiki/langs/shellsession.mjs'), import('shiki/langs/http.mjs'),
      import('shiki/langs/json.mjs'), import('shiki/langs/javascript.mjs'), import('shiki/langs/typescript.mjs'),
      import('shiki/langs/python.mjs'), import('shiki/langs/ruby.mjs'), import('shiki/langs/php.mjs'),
      import('shiki/langs/java.mjs'), import('shiki/langs/c.mjs'), import('shiki/langs/csharp.mjs'),
      import('shiki/langs/go.mjs'), import('shiki/langs/sql.mjs'), import('shiki/langs/yaml.mjs'),
      import('shiki/langs/xml.mjs'), import('shiki/langs/html.mjs'), import('shiki/langs/diff.mjs'),
      import('shiki/langs/docker.mjs'), import('shiki/langs/powershell.mjs'), import('shiki/langs/asm.mjs'),
      import('shiki/langs/solidity.mjs'), import('shiki/langs/cpp.mjs'), import('shiki/langs/make.mjs'), import('shiki/langs/ini.mjs'),
    ],
  }));

export async function highlight(code: string, lang: string): Promise<ElementContent[]> {
  const h = await highlighter();
  if (!lang || code.length > 60_000 || !h.getLoadedLanguages().includes(lang)) return [{ type: 'text', value: code }];
  const { tokens } = h.codeToTokens(code, { lang, theme: 'classes' });
  const out: ElementContent[] = [];
  tokens.forEach((line, i) => {
    if (i) out.push({ type: 'text', value: '\n' });
    for (const token of line) {
      const name = CLASS[(token.color ?? '').toLowerCase().slice(0, 7)];
      const text: ElementContent = { type: 'text', value: token.content };
      out.push(name ? ({ type: 'element', tagName: 'span', properties: { className: [name] }, children: [text] } satisfies Element) : text);
    }
  });
  return out;
}
