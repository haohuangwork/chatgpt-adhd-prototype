/** Rich text: plain string, or segments where `{ b }` renders as bold. */
export type RichSegment = string | { b: string }
export type Rich = string | RichSegment[]

export type Block =
  | { type: 'p'; text: Rich }
  | { type: 'ul' | 'ol'; items: Rich[] }
  | { type: 'tip'; label: string; text: Rich }

export type Level = 'summary' | 'standard' | 'detailed'
export const LEVELS: { value: Level; label: string }[] = [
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
  /** Shown first when the student says the topic is new to them. */
  keyTerm: Rich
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
      return b.items.map((i, n) => `${b.type === 'ol' ? `${n + 1}.` : '•'} ${richToText(i)}`).join('\n')
    })
    .join('\n\n')
}
