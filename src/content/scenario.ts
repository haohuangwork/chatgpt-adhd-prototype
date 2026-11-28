import type { Block, Familiarity, Goal, SectionContent, SectionId } from './types'
import { PLAN_SECTIONS } from './sourcesPlan'

/**
 * All demo content for the single research-paper scenario.
 * Topic: sleep duration and memory recall among university students.
 * This is illustrative sample content, not a real course requirement.
 */

export const DEMO_REQUEST = 'Here is my research paper assignment. Can you help me get started?'

export const DEMOS = [
  {
    id: 'demo-1',
    label: 'Demo 1 · Broad request',
    request: DEMO_REQUEST,
    outcome: 'ChatGPT asks one quick question first',
  },
  {
    id: 'demo-2',
    label: 'Demo 2 · Detailed request',
    request: 'I’m new to psychology and need to find five peer-reviewed sources on sleep and memory by Friday. Can you give me a step-by-step plan?',
    outcome: 'ChatGPT shows how it understood you and answers directly',
  },
]

export const SAMPLE_ASSIGNMENT = {
  fileName: 'Research paper assignment',
  meta: 'Sample assignment · demo content',
  disclaimer: 'Illustrative sample for this prototype — not a real course requirement.',
  title: 'Research Paper (sample)',
  items: [
    'Select a research topic related to how university students learn.',
    'Develop a focused research question about that topic.',
    'Find at least five relevant peer-reviewed academic sources.',
    'Submit a short proposal with your topic, question, and source list.',
  ],
}

/* ───────────── A1 — Clarify Support Intent ───────────── */

export const GOAL_OPTIONS: { value: Goal; title: string; description: string }[] = [
  { value: 'understand', title: 'Understand the assignment', description: 'Explain the requirements in plain language' },
  { value: 'firstStep', title: 'Find a first step', description: 'Help me begin with something manageable' },
  { value: 'narrow', title: 'Help me narrow a topic', description: 'Turn a broad interest into something researchable' },
  { value: 'other', title: 'Other', description: '' },
]

export const FAMILIARITY_OPTIONS: { value: Familiarity; label: string }[] = [
  { value: 'new', label: "I'm new to this" },
  { value: 'little', label: 'I know a little' },
  { value: 'familiar', label: "I'm familiar with it" },
  { value: 'unsure', label: 'Not sure yet' },
]

export function goalLabel(goal: Goal | null, custom: string): string {
  if (goal === 'other') return custom ? `“${custom}”` : 'Other'
  return GOAL_OPTIONS.find((g) => g.value === goal)?.title ?? ''
}

export function familiarityLabel(f: Familiarity | null): string {
  return FAMILIARITY_OPTIONS.find((o) => o.value === f)?.label ?? ''
}

/* ───────────── B2 + B1 — Adjustable Guidance ───────────── */

export const GUIDANCE_TITLE = 'Getting started on your research paper'

export interface IntentLike {
  goal: Goal | null
  customGoal: string
  familiarity: Familiarity | null
  skipped: boolean
}

export function guidanceIntro(intent: IntentLike): { lead: string; nextStep: string; suggested: SectionId | null } {
  const goal = intent.skipped ? null : intent.goal
  let lead: string
  let nextStep: string
  let suggested: SectionId | null = null

  switch (goal) {
    case 'understand':
      lead =
        'In plain language, the assignment asks for three things: pick a topic, turn it into one research question, and find peer-reviewed sources that help answer it. Each part is a section below — open the one you want to read first.'
      nextStep = 'Read the three section titles below. Together they are the whole assignment.'
      break
    case 'firstStep':
      lead =
        'Let’s start small. The most manageable first move is comparing a few topic ideas — it takes about 10 minutes and makes the later steps easier. The full assignment is broken into three sections below.'
      nextStep = 'Write down two or three topic ideas you are curious about, such as “sleep and memory.” (About 10 minutes.)'
      suggested = 'topics'
      break
    case 'narrow':
      lead =
        'Narrowing a topic means moving from a broad interest, like “sleep,” to something specific you can research, like sleep duration and memory recall among university students. The sections below walk through it.'
      nextStep = 'Choose one group of people (for example, university students) and two things to connect (for example, sleep duration and memory recall).'
      suggested = 'question'
      break
    case 'other':
      if (!intent.customGoal.trim()) {
        lead =
          'Here is an overview of the assignment in three parts. Open any section to read it, and choose how much detail you want inside each one.'
        nextStep = 'Open whichever section you would like to start with, or tell me more in the chat.'
        break
      }
      lead = `You asked for help with: “${intent.customGoal.trim()}”. I’ve kept the assignment overview below so you can open the part that is closest to that.`
      nextStep = 'Open the section that best matches what you need, or tell me more in the chat.'
      break
    default:
      lead =
        'Here is an overview of the assignment in three parts. Open any section to read it, and choose how much detail you want inside each one.'
      nextStep = 'Open whichever section you would like to start with.'
  }

  if (!intent.skipped) {
    if (intent.familiarity === 'new') lead += ' Since this topic is new to you, each section starts with one key term.'
    if (intent.familiarity === 'familiar') lead += ' Since you are familiar with the topic, the Summary view may be all you need.'
    if (intent.familiarity === 'unsure')
      lead += ' Not sure how familiar you are yet? That’s fine — start with Summary and switch to more detail whenever you like.'
  }

  return { lead, nextStep, suggested }
}

export const SECTIONS: SectionContent[] = [
  {
    id: 'topics',
    title: 'Compare possible topics',
    preview: 'Weigh two or three ideas by interest, scope, and how easy sources are to find.',
    keyTerm: [{ b: 'Scope' }, ' means how much ground your paper covers. A narrower scope is easier to research well.'],
    levels: {
      summary: [
        { type: 'p', text: 'Pick two or three ideas you are curious about and compare them on interest, scope, and available sources.' },
        { type: 'tip', label: 'Try this', text: 'List “sleep and memory,” “caffeine and focus,” and “social media and mood,” then star the one you would enjoy reading about.' },
      ],
      standard: [
        {
          type: 'p',
          text: 'A good topic is interesting to you, narrow enough to cover in one paper, and supported by published research. Comparing a few options quickly keeps you from committing too early.',
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Interest:' }, ' Would you enjoy reading eight to ten articles about it?'],
            [{ b: 'Scope:' }, ' Can you describe it in one sentence?'],
            [{ b: 'Sources:' }, ' Does a quick database search return peer-reviewed studies?'],
          ],
        },
        { type: 'tip', label: 'Example', text: '“Sleep and memory” scores well: it is relatable, focused, and widely studied.' },
      ],
      detailed: [
        {
          type: 'p',
          text: 'A good topic is interesting to you, narrow enough to cover in one paper, and supported by published research. Comparing options side by side also makes the decision feel smaller: you are choosing between a few concrete ideas instead of from everything.',
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Interest:' }, ' Would you enjoy reading eight to ten articles about it?'],
            [{ b: 'Scope:' }, ' Can you describe it in one sentence?'],
            [{ b: 'Sources:' }, ' Does a quick database search return peer-reviewed studies?'],
            [{ b: 'Fit:' }, ' Does it match the assignment’s focus on how university students learn?'],
          ],
        },
        {
          type: 'p',
          text: 'If two topics tie, choose the one with clearer measurable variables. “Sleep duration” (hours per night) and “memory recall” (scores on a memory test) are easy to define, which will help when you write your research question.',
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Sleep and memory' }, ' — high interest, focused, many studies.'],
            [{ b: 'Caffeine and focus' }, ' — interesting, but studies measure “focus” in very different ways.'],
            [{ b: 'Social media and mood' }, ' — very broad; it would need narrowing first.'],
          ],
        },
      ],
    },
  },
  {
    id: 'question',
    title: 'Choose a research question',
    preview: 'Turn your topic into one clear question you can answer with sources.',
    keyTerm: [{ b: 'Variable' }, ' means something you can measure, like hours of sleep or a memory test score.'],
    levels: {
      summary: [
        { type: 'p', text: 'Turn your topic into a single question that connects two things you can look up.' },
        { type: 'tip', label: 'Try this', text: 'Write one sentence that starts with “How is…” and names both sleep and memory.' },
      ],
      standard: [
        {
          type: 'p',
          text: 'A research question gives your paper one clear focus. It should be specific enough to answer in a few pages and open enough that sources can add something to it.',
        },
        {
          type: 'ol',
          items: [
            [{ b: 'Name your topic:' }, ' sleep and memory.'],
            [{ b: 'Add who you are studying:' }, ' university students.'],
            [{ b: 'Decide what you will connect:' }, ' how long students sleep and how well they remember information.'],
          ],
        },
        { type: 'tip', label: 'Example', text: '“How does sleep affect memory in university students?”' },
      ],
      detailed: [
        {
          type: 'p',
          text: 'A research question gives your paper one clear focus. A strong question names a population, the variables you care about, and the relationship between them. Avoid yes-or-no wording — it tends to produce a short answer rather than a discussion.',
        },
        {
          type: 'ol',
          items: [
            [{ b: 'Population:' }, ' university students.'],
            [{ b: 'Variables:' }, ' sleep duration (hours per night) and memory recall (performance on a memory task).'],
            [{ b: 'Relationship:' }, ' use neutral wording such as “How is … related to …?” instead of assuming an effect.'],
            [{ b: 'Check:' }, ' before you commit, make sure you can find peer-reviewed studies about sleep duration and memory recall.'],
          ],
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Feasibility:' }, ' studies on university students may be fewer than studies on adults in general.'],
            [{ b: 'Scope:' }, ' “sleep during exam periods” is narrower — useful if you find too many results.'],
            [{ b: 'Neutral wording:' }, ' it keeps you open to what the studies actually found.'],
          ],
        },
        { type: 'tip', label: 'Illustrative question', text: '“How is sleep duration related to memory recall among university students?”' },
      ],
    },
  },
  {
    id: 'sources',
    title: 'Find relevant sources',
    preview: 'Search academic databases and check abstracts to see whether studies fit.',
    keyTerm: [{ b: 'Peer-reviewed' }, ' means other researchers checked the study before it was published.'],
    levels: {
      summary: [
        { type: 'p', text: 'Find peer-reviewed studies about sleep duration and memory recall.' },
        { type: 'tip', label: 'Try this', text: 'Search your library database for “sleep duration” AND “memory recall.”' },
      ],
      standard: [
        {
          type: 'p',
          text: 'Peer-reviewed studies are articles checked by other researchers before publication. Your library’s academic databases are the most reliable place to find them.',
        },
        {
          type: 'ol',
          items: [
            'Search a database such as PsycINFO or Google Scholar with your two key terms.',
            'Read each abstract to check that the study looks at both sleep and memory.',
            'Save three to five relevant studies and note why each one fits.',
          ],
        },
        { type: 'tip', label: 'Example search', text: '“sleep duration” AND “memory recall” AND “college students”' },
      ],
      detailed: [
        {
          type: 'p',
          text: 'Peer-reviewed studies are articles checked by other researchers before publication. The sample assignment asks for at least five. The steps below help you judge whether what you find is relevant and whether you have enough to work with.',
        },
        {
          type: 'ol',
          items: [
            'Search a database such as PsycINFO or Google Scholar with your two key terms.',
            'Turn on the “peer-reviewed” filter and, if needed, limit results to the last ten years.',
            'Read each abstract to check that the study measures both sleep and memory.',
            'Save relevant studies with a one-line note on why each fits your question.',
          ],
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Too many results:' }, ' add your population (“university students”) or a time frame.'],
            [{ b: 'Too few results:' }, ' try related terms such as “sleep quality,” “sleep deprivation,” or “learning.”'],
            [{ b: 'Keep a search log:' }, ' note the database, search terms, and number of results so you do not repeat searches.'],
          ],
        },
        { type: 'tip', label: 'Example search', text: '“sleep duration” AND (“memory recall” OR “memory consolidation”) AND “university students”' },
      ],
    },
  },
]

/** Sections for any response variant (B3 needs titles for whichever response a passage came from). */
const ALL_SECTIONS: SectionContent[] = [...SECTIONS, ...PLAN_SECTIONS]

export function getSection(id: SectionId): SectionContent {
  return ALL_SECTIONS.find((s) => s.id === id)!
}

/* ───────────── Prepared responses (B3 side chat + main chat) ───────────── */

const ENOUGH_SOURCES: Block[] = [
  {
    type: 'p',
    text: 'A quick way to check: search your library database for “sleep duration” AND “memory recall,” then skim the abstracts of the first 10–20 results.',
  },
  {
    type: 'ul',
    items: [
      'Count how many studies actually look at both sleep and memory.',
      'If at least five fit, you likely have enough — the sample assignment asks for five.',
      'If you find fewer, broaden your keywords (for example, “sleep” AND “memory”) or widen the group to “young adults.”',
    ],
  },
]

const PEER_REVIEWED: Block[] = [
  {
    type: 'p',
    text: 'Peer-reviewed means other experts in the field read and checked the study before a journal published it. It is a quality filter, not a guarantee.',
  },
  { type: 'tip', label: 'Quick check', text: 'In most library databases, tick the “Peer-reviewed” or “Scholarly journals” filter.' },
]

const ABSTRACT: Block[] = [
  {
    type: 'p',
    text: 'An abstract is the short summary at the top of a study — usually one paragraph. Reading it first tells you whether the full article is worth your time.',
  },
  { type: 'tip', label: 'Look for', text: 'Who was studied, what was measured (sleep? memory?), and the main finding.' },
]

const DATABASES: Block[] = [
  {
    type: 'p',
    text: 'Start with your university library’s search page. For this topic, PsycINFO (psychology) and PubMed (health) are good fits, and Google Scholar is useful for a broad first look.',
  },
]

const KEYWORDS: Block[] = [
  { type: 'p', text: 'Adjusting keywords is normal. Change one thing at a time so you can tell what helped.' },
  {
    type: 'ul',
    items: [
      [{ b: 'Too few results:' }, ' use broader or related terms — “sleep quality,” “sleep loss,” “learning.”'],
      [{ b: 'Too many results:' }, ' add “university students” or limit to recent years.'],
    ],
  },
]

const VARIABLES: Block[] = [
  {
    type: 'p',
    text: 'A variable is something researchers measure. Here, sleep duration is usually measured in hours per night, and memory recall is often measured with a test where people remember words or facts.',
  },
]

const QUESTION_HELP: Block[] = [
  {
    type: 'p',
    text: 'A good research question is specific (who and what), uses neutral wording, and can be answered with sources rather than a simple yes or no.',
  },
  { type: 'tip', label: 'Compare', text: '“Does sleep help memory?” → “How is sleep duration related to memory recall among university students?”' },
]

const BROAD_SIDE: Block[] = [
  {
    type: 'p',
    text: 'That is a bigger question about your whole paper. Briefly: once you have a question and three to five sources, sketch an outline — introduction, what the studies found, what it means for students, and a conclusion.',
  },
]

export const PLAN_RESPONSE: Block[] = [
  { type: 'p', text: 'Here is a simple path from where you are now to a first draft. You do not need to do it all at once.' },
  {
    type: 'ol',
    items: [
      'Pick your topic — for example, sleep and memory.',
      'Write a draft research question. You can revise it later.',
      'Find and save three to five peer-reviewed studies.',
      'Sketch an outline: introduction, what the studies found, what it means for students, conclusion.',
    ],
  },
  { type: 'tip', label: 'Next step', text: 'Choose just one of these to do today. The first one takes about ten minutes.' },
]

function sectionExample(sectionId?: SectionId): Block[] {
  switch (sectionId) {
    case 'topics':
      return [{ type: 'p', text: 'Example: if you like psychology, compare “sleep and memory” with “caffeine and focus.” Sleep and memory is easier to research because both are simple to measure.' }]
    case 'question':
      return [{ type: 'p', text: 'Example: “How is sleep duration related to memory recall among university students?” It names who (students), and what (sleep duration, memory recall).' }]
    case 'sources':
      return [{ type: 'p', text: 'Example: a study that asks students to log their sleep for a week and then take a word-recall test would be a strong fit for your question.' }]
    default:
      return [{ type: 'p', text: 'Example: a study that compares memory test scores of students who slept six hours with those who slept eight hours.' }]
  }
}

function simpler(excerpt: string, sectionId?: SectionId): Block[] {
  const e = excerpt.toLowerCase()
  if (e.includes('peer-reviewed') || e.includes('peer reviewed')) return PEER_REVIEWED
  if (e.includes('abstract')) return ABSTRACT
  if (e.includes('variable') || e.includes('measurable')) return VARIABLES
  if (e.includes('scope')) return [{ type: 'p', text: 'In simpler words: scope is how big your topic is. “Sleep” is huge; “sleep duration and memory in university students” is a size you can cover.' }]
  const section = sectionId ? getSection(sectionId) : null
  return [
    {
      type: 'p',
      text: section
        ? `In simpler words: this part is about “${section.title.toLowerCase()}.” ${richToPlain(section.levels.summary[0])}`
        : 'In simpler words: this passage suggests one small, concrete action you can take next on your paper.',
    },
  ]
}

function richToPlain(b: Block): string {
  if (b.type === 'p' || b.type === 'tip') return typeof b.text === 'string' ? b.text : b.text.map((s) => (typeof s === 'string' ? s : s.b)).join('')
  return ''
}

const BROAD_PATTERN =
  /\b(whole|entire|overall)\b|\boutline\b|\bstructure\b|\bplan (my|the|this)\b|\bstart writing\b|\bintroduction\b|\bthesis\b|\bdeadline\b|\bwhat should i do next\b|\bnext steps?\b|\bhow (do|should) i (write|organi[sz]e)\b/i

export function isBroadQuestion(q: string): boolean {
  return BROAD_PATTERN.test(q)
}

export interface PreparedReply {
  blocks: Block[]
  broad: boolean
  prepared: boolean
}

/** Deterministic reply for the B3 side chat. */
export function sideChatReply(question: string, excerpt: string, sectionId?: SectionId): PreparedReply {
  const q = question.toLowerCase()
  if (isBroadQuestion(q)) return { blocks: BROAD_SIDE, broad: true, prepared: true }
  if (/enough|how many|sufficient|too few/.test(q) && /source|stud|article|paper|result/.test(q)) return { blocks: ENOUGH_SOURCES, broad: false, prepared: true }
  if (/peer.?review|scholarly/.test(q)) return { blocks: PEER_REVIEWED, broad: false, prepared: true }
  if (/abstract/.test(q)) return { blocks: ABSTRACT, broad: false, prepared: true }
  if (/database|where (do|can|should) i (search|look|find)|google scholar|psycinfo|pubmed|library/.test(q)) return { blocks: DATABASES, broad: false, prepared: true }
  if (/keyword|search term|broaden|no results|too many/.test(q)) return { blocks: KEYWORDS, broad: false, prepared: true }
  if (/variable|measur/.test(q)) return { blocks: VARIABLES, broad: false, prepared: true }
  if (/research question|good question|yes.?or.?no|wording/.test(q)) return { blocks: QUESTION_HELP, broad: false, prepared: true }
  if (/example|for instance/.test(q)) return { blocks: sectionExample(sectionId), broad: false, prepared: true }
  if (/simpl|plain|mean|explain|confus|don.?t understand|what is|what's/.test(q)) return { blocks: simpler(excerpt, sectionId), broad: false, prepared: true }
  return {
    blocks: [
      {
        type: 'p',
        text: `This prototype has prepared answers for a few questions about the sleep-and-memory scenario, so it can’t fully answer that one. About the passage you selected: it is part of “${sectionId ? getSection(sectionId).title : 'the response'}.” Try asking what a term means, for an example, or how to tell whether you have enough sources.`,
      },
    ],
    broad: false,
    prepared: false,
  }
}

/** Suggested first questions shown in an empty side chat, based on the excerpt. */
export function sideChatSuggestions(excerpt: string): string[] {
  const e = excerpt.toLowerCase()
  const out: string[] = []
  if (/source|stud|peer/.test(e)) out.push('How can I tell if there are enough sources?')
  if (/peer.?review/.test(e)) out.push('What does peer-reviewed mean?')
  if (/question/.test(e) && out.length < 2) out.push('What makes a research question good?')
  if (/abstract/.test(e) && out.length < 2) out.push('What is an abstract?')
  out.push('Can you explain this more simply?')
  if (out.length < 3) out.push('Can you give an example?')
  return out.slice(0, 3)
}

/** Deterministic reply for the main conversation after guidance exists. */
export function mainChatReply(text: string): PreparedReply {
  const q = text.toLowerCase()
  if (isBroadQuestion(q)) return { blocks: PLAN_RESPONSE, broad: true, prepared: true }
  if (/enough|how many/.test(q) && /source|stud|article/.test(q)) return { blocks: ENOUGH_SOURCES, broad: false, prepared: true }
  if (/peer.?review/.test(q)) return { blocks: PEER_REVIEWED, broad: false, prepared: true }
  if (/research question|question/.test(q)) return { blocks: QUESTION_HELP, broad: false, prepared: true }
  if (/source|database|search|find/.test(q)) return { blocks: [...DATABASES, ...KEYWORDS], broad: false, prepared: true }
  if (/topic|narrow/.test(q)) return { blocks: getSection('topics').levels.standard, broad: false, prepared: true }
  return {
    blocks: [
      {
        type: 'p',
        text: `This prototype has prepared responses for the sleep-and-memory research paper scenario, so it can’t give a real answer to “${text.trim()}”.`,
      },
      {
        type: 'p',
        text: 'You can open a section above, select any passage and choose Ask in Context, or ask about planning your paper or finding sources.',
      },
    ],
    broad: false,
    prepared: false,
  }
}
