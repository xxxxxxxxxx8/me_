'use client';
import type { ComponentType } from 'react';
import type { DemoName } from '@/lib/demos';

const DEMOS: Record<DemoName, ComponentType> = {};

export function Demo({ name }: { name: string }) {
  const Live = (DEMOS as Record<string, ComponentType>)[name];
  return Live ? <Live /> : null;
}
