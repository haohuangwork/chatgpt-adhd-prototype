import type { Block, Familiarity, Goal, GuidanceVariant, SectionContent, SectionId } from './types'
import { GUIDANCE_TITLE, SECTIONS, guidanceIntro, type IntentLike } from './scenario'
import { PLAN_SECTIONS } from './sourcesPlan'

/**
 * Simulated "assess before acting" step.
 *
 * A real model would judge this from the meaning of the request. The prototype simulates the
 * same decision with transparent rules:
 *   1. Check a few dimensions — goal, topic, familiarity, requirements.
 *   2. Fill in what the student already said (and keep the evidence, so it can be shown).
 *   3. Ask (A1) only if a gap would meaningfully change the answer. Here that is the goal:
 *      without it, every answer is a guess. Missing familiarity or requirements are low impact —
 *      the response can start at Standard and use general advice.
 */

export interface UnderstoodItem {
  label: string
  value: string
  /** Words from the student's message that support this, shown as evidence. */
  evidence?: string
}

export interface GapItem {
  label: string
  /** How the response handles the gap without asking. */
  handling: string
}

export interface Assessment {
  ask: boolean
  /** One-sentence explanation of the decision, shown to the student. */
  reason: string
  goal: Goal | null
  /** Used when goal is "other": the need in the student's own words. */
  customGoal: string
  familiarity: Familiarity | null
  variant: GuidanceVariant
  understood: UnderstoodItem[]
  gaps: GapItem[]
  count: string | null
  deadline: string | null
}

const NUMBER_WORDS: Record<string, string> = { three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', ten: '10' }
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function quoteFrom(text: string, re: RegExp): string | undefined {
  const m = text.match(re)
  return m ? m[0].trim() : undefined
}

export function assessRequest(text: string): Assessment {
  const t = text.toLowerCase()
  const understood: UnderstoodItem[] = []
  const gaps: GapItem[] = []

  /* ── Goal ── */
  let goal: Goal | null = null
  let customGoal = ''
  let variant: GuidanceVariant = 'start'
  let goalText = ''
  let goalEvidence: string | undefined

  const sourcesRe = /(find|look for|search for|get|gather)[^.?!]*(sources|articles|studies|papers)/i
  if (sourcesRe.test(text)) {
    goal = 'other'
    variant = 'sourcesPlan'
    const wantsPlan = /step.?by.?step|plan/.test(t)
    customGoal = wantsPlan ? 'Find peer-reviewed sources with a step-by-step plan' : 'Find peer-reviewed sources'
    goalText = customGoal
    goalEvidence = quoteFrom(text, sourcesRe)
  } else if (/narrow|too broad|pick a topic|choose a topic/.test(t)) {
    goal = 'narrow'
    goalText = 'Help me narrow a topic'
    goalEvidence = quoteFrom(text, /[^.?!]*(narrow|too broad|pick a topic|choose a topic)[^.?!]*/i)
  } else if (/first step|break (it|this) down|small step|where (do|should) i (start|begin)\??$/.test(t)) {
    goal = 'firstStep'
    goalText = 'Find a first step'
    goalEvidence = quoteFrom(text, /[^.?!]*(first step|break (it|this) down|small step|where (do|should) i (start|begin))[^.?!]*/i)
  } else if (/(explain|understand|clarify|plain language|what does).*(assignment|requirement|instruction|prompt)/.test(t)) {
    goal = 'understand'
    goalText = 'Understand the assignment'
    goalEvidence = quoteFrom(text, /[^.?!]*(explain|understand|clarify|plain language|what does)[^.?!]*/i)
  }
  if (goal) understood.push({ label: 'What you need', value: goalText, evidence: goalEvidence })

  /* ── Topic ── */
  const hasTopic = /sleep/.test(t) && /memor/.test(t)
  if (hasTopic) understood.push({ label: 'Topic', value: 'Sleep and memory', evidence: quoteFrom(text, /sleep[^.?!]{0,30}memor\w*/i) })
  else gaps.push({ label: 'Your topic', handling: 'I’ll use the sample assignment’s example: sleep and memory.' })

  /* ── Familiarity ── */
  let familiarity: Familiarity | null = null
  let famValue = ''
  const newM = text.match(/(i['’]?m|i am) (new to|a beginner (in|at)|just starting)\s*([a-z ]+?)?(?=[,.!?]| and |$)/i) ?? text.match(/(first time|never (studied|taken|done))[^,.!?]*/i)
  const familiarM = text.match(/(familiar with|studied [^,.!?]* before|background in|know a lot about)[^,.!?]*/i)
  const littleM = text.match(/(know a little|some background|a bit about)[^,.!?]*/i)
  if (newM) {
    familiarity = 'new'
    const subject = newM[4]?.trim()
    famValue = subject ? `New to ${subject}` : 'New to this topic'
  } else if (familiarM) {
    familiarity = 'familiar'
    famValue = 'Familiar with the topic'
  } else if (littleM) {
    familiarity = 'little'
    famValue = 'Knows a little'
  }
  const famMatch = newM ?? familiarM ?? littleM
  if (familiarity) understood.push({ label: 'Experience', value: famValue, evidence: famMatch?.[0].trim() })
  else gaps.push({ label: 'How familiar you are', handling: 'Each section starts at Standard; you can switch to Summary or Detailed any time.' })

  /* ── Requirements ── */
  const reqs: string[] = []
  const countM = text.match(/\b(\d+|three|four|five|six|seven|eight|ten)\s+(peer.?reviewed\s+)?(academic\s+)?(sources|articles|studies|papers)/i)
  const count = countM ? (NUMBER_WORDS[countM[1].toLowerCase()] ?? countM[1]) : null
  if (countM) reqs.push(`${count} ${countM[2] ? 'peer-reviewed ' : ''}sources`)
  const dayM = text.match(new RegExp(`\\b(by|before|due|on)\\s+(${DAYS.join('|')}|tomorrow|next week|the end of the week)`, 'i'))
  const deadline = dayM ? cap(dayM[2].toLowerCase()) : null
  if (deadline) reqs.push(`Due ${deadline}`)
  if (reqs.length) understood.push({ label: 'Requirements', value: reqs.join(' · '), evidence: [countM?.[0], dayM?.[0]].filter(Boolean).join(' … ') })
  if (variant === 'sourcesPlan') gaps.push({ label: 'Which databases your library has', handling: 'I’ll suggest common ones: Google Scholar and PsycINFO.' })

  const ask = goal === null
  const reason = ask
    ? 'Your message doesn’t say what kind of help you want yet, and that changes the whole answer — so I’ll ask one quick question first.'
    : 'You told me what you need, so a question first wouldn’t change my answer much. Anything you didn’t mention has a sensible default.'

  return { ask, reason, goal, customGoal, familiarity, variant, understood, gaps, count, deadline }
}

/* ───────────── Response model per variant ───────────── */

export interface Extension {
  id: string
  /** Phrase shown inline in the sentence. */
  phrase: string
  /** What gets posted as the student's message if they follow it. */
  prompt: string
  reply: Block[]
}

export interface GuidanceModel {
  title: string
  lead: string
  nextStep: string
  suggested: SectionId | null
  sections: SectionContent[]
  /** In-dialogue offers for needs the student may have but didn't state. */
  extensions: Extension[]
}

const START_EXTENSIONS: Extension[] = [
  {
    id: 'tiny-steps',
    phrase: 'break the first step into five-minute pieces',
    prompt: 'Can you break the first step into five-minute pieces?',
    reply: [
      { type: 'p', text: 'Here is the first step in three small pieces. Stop after any of them — each one counts.' },
      {
        type: 'ol',
        items: [
          'Open a blank note and title it “Paper ideas.” (1 minute)',
          'Write down any three things about student life you are curious about. They don’t need to be good. (3 minutes)',
          'Put a star next to the one you would most like to read about. (1 minute)',
        ],
      },
    ],
  },
  {
    id: 'compare-two',
    phrase: 'help you choose between two topic ideas',
    prompt: 'Can you help me choose between two topic ideas?',
    reply: [
      { type: 'p', text: 'Sure. Tell me your two ideas, and I’ll compare them on three things: how interesting they are to you, how focused they are, and how easy it is to find studies.' },
      { type: 'tip', label: 'Example', text: '“Sleep and memory” vs. “caffeine and focus” — sleep and memory is easier to research because both are simple to measure.' },
    ],
  },
  {
    id: 'terms',
    phrase: 'explain a word you’re unsure about',
    prompt: 'Can you explain a word I’m unsure about?',
    reply: [
      {
        type: 'p',
        text: 'Of course. You can type the word here, or select it in any of my replies and choose Start in side chat — the explanation will open beside the text so you don’t lose your place.',
      },
    ],
  },
]

const PLAN_EXTENSIONS: Extension[] = [
  {
    id: 'read-first',
    phrase: 'help you decide which study to read first',
    prompt: 'Can you help me decide which study to read first?',
    reply: [
      { type: 'p', text: 'Start with the study closest to your exact topic — one that looks at students, sleep duration, and memory together. Then:' },
      {
        type: 'ol',
        items: ['Read its abstract and conclusion first.', 'Next, pick the most recent study on your list.', 'Leave long review articles until last. They are useful background for your introduction.'],
      },
      { type: 'tip', label: 'If you only have time for one', text: 'Read the one closest to your topic. That single study will shape the rest.' },
    ],
  },
  {
    id: 'sessions',
    phrase: 'help you fit these stages into short sessions before Friday',
    prompt: 'Can you help me fit these stages into short sessions before Friday?',
    reply: [
      { type: 'p', text: 'Here is one way to spread the work into short sessions. Move them around to fit your week.' },
      {
        type: 'ul',
        items: [
          [{ b: 'Session 1 (25 min):' }, ' search Google Scholar and start your list.'],
          [{ b: 'Session 2 (25 min):' }, ' search PsycINFO and add to the same list.'],
          [{ b: 'Session 3 (25 min):' }, ' check abstracts — mark “fits” or “doesn’t fit.”'],
          [{ b: 'Session 4 (25 min):' }, ' choose your five and write one line for each.'],
        ],
      },
      { type: 'tip', label: 'If a session slips', text: 'Just do the next one. The order matters more than the day.' },
    ],
  },
  {
    id: 'peer-check',
    phrase: 'show you how to check whether a source is peer-reviewed',
    prompt: 'How can I check whether a source counts as peer-reviewed?',
    reply: [
      { type: 'p', text: 'Peer-reviewed means other researchers checked the study before a journal published it. Two quick checks:' },
      {
        type: 'ul',
        items: [
          'In PsycINFO or your library search, turn on the “Peer-reviewed” or “Scholarly journals” filter.',
          'For a Google Scholar result, look up the journal name. If it is an academic journal, its website will describe its review process.',
        ],
      },
    ],
  },
]

export function guidanceFor(variant: GuidanceVariant, intent: IntentLike, assessment: Assessment | null): GuidanceModel {
  if (variant === 'sourcesPlan') {
    const count = assessment?.count ?? '5'
    const by = assessment?.deadline ? ` by ${assessment.deadline}` : ''
    let lead = `Here is a step-by-step plan to find ${count} peer-reviewed sources on sleep and memory${by}. It has three stages you can spread across the week — open whichever one you are on.`
    if (intent.familiarity === 'new') lead += ' Since this topic is new to you, the Detailed view lists the key terms for each stage.'
    if (intent.familiarity === 'familiar') lead += ' Since you are familiar with the topic, the Summary view may be all you need.'
    return {
      title: `Plan: ${count} peer-reviewed sources${by}`,
      lead,
      nextStep: 'In stage 1 below, Search two databases, run one search for “sleep” AND “memory” in Google Scholar and skim the first page of titles. (About 15 minutes.)',
      suggested: 'search',
      sections: PLAN_SECTIONS,
      extensions: PLAN_EXTENSIONS,
    }
  }
  const { lead, nextStep, suggested } = guidanceIntro(intent)
  return { title: GUIDANCE_TITLE, lead, nextStep, suggested, sections: SECTIONS, extensions: START_EXTENSIONS }
}
