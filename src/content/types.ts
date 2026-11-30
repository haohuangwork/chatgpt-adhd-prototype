/** Rich text: plain string, or segments where `{ b }` renders as bold. */
export type RichSegment = string | { b: string }
export type Rich = string | RichSegment[]

export type Block =
  | { type: 'p'; text: Rich }
  | { type: 'ul' | 'ol'; items: Rich[] }
  | { type: 'tip'; label: string; text: Rich }
  /** A small left-to-right flow used in Summary to show steps at a glance. */
  | { type: 'flow'; label: string; steps: string[] }
  /** A compact comparison table used in Summary. */
  | { type: 'table'; label: string; head: string[]; rows: string[][] }
  /** Terms used in a section, collected in one place (co-design: look terms up instead of reading long text). */
  | { type: 'glossary'; label: string; items: [term: string, meaning: string][] }

export type Level = 'summary' | 'standard' | 'detailed'
export const LEVELS: { value: Level; label: string }[] = [
  // Ordered from least to most detail. Standard (the middle) is the default each section opens at.
  { value: 'summary', label: 'Summary' },
  { value: 'standard', label: 'Standard' },
  { value: 'detailed', label: 'Detailed' },
]

export type SectionId = 'topics' | 'question' | 'sources' | 'search' | 'screen' | 'save'

/** Which structured response the guidance turn shows. */
export type GuidanceVariant = 'start' | 'sourcesPlan'

export interface SectionContent {
  id: SectionId
  title: string
  preview: string
  levels: Record<Level, Block[]>
}

export type Goal = 'understand' | 'firstStep' | 'narrow' | 'other'
export type Familiarity = 'new' | 'little' | 'familiar' | 'unsure'

export function richToText(rich: Rich): string {
  if (typeof rich === 'string') return rich
  return rich.map((s) => (typeof s === 'string' ? s : s.b)).join('')
}

export function blocksToText(blocks: Block[]): string {
  return blocks
    .map((b) => {
      if (b.type === 'p') return richToText(b.text)
      if (b.type === 'tip') return `${b.label}: ${richToText(b.text)}`
      if (b.type === 'flow') return `${b.label}: ${b.steps.join(' → ')}`
      if (b.type === 'glossary') return `${b.label}\n${b.items.map(([t, m]) => `${t}: ${m}`).join('\n')}`
      if (b.type === 'table') return [b.head.join(' | '), ...b.rows.map((r) => r.join(' | '))].join('\n')
      return b.items.map((i, n) => `${b.type === 'ol' ? `${n + 1}.` : '•'} ${richToText(i)}`).join('\n')
    })
    .join('\n\n')
}
