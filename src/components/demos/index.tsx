'use client';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { DemoName } from '@/lib/demos';
import './demos.css';

// Each demo is its own download, fetched only by the page that shows it.
const DEMOS: Record<DemoName, ComponentType> = {
  'language-model': dynamic(() => import('./language-model').then((m) => m.LanguageModelDemo)),
  'llm-history': dynamic(() => import('./llm-history').then((m) => m.LlmHistoryDemo)),
  rag: dynamic(() => import('./rag').then((m) => m.RagDemo)),
  'bug-class': dynamic(() => import('./bug-class').then((m) => m.BugClassDemo)),
};

export function Demo({ name }: { name: string }) {
  const Live = (DEMOS as Record<string, ComponentType>)[name];
  return Live ? <Live /> : null;
}
