import type { SectionContent } from './types'

/**
 * Demo 2 response: a step-by-step plan for finding five peer-reviewed sources by Friday.
 * Same B2 + B1 structure as the getting-started guidance (three stages × three detail levels).
 * Illustrative content only.
 */
export const PLAN_SECTIONS: SectionContent[] = [
  {
    id: 'search',
    title: 'Search two databases',
    preview: 'Run a few keyword searches and collect possible studies.',
    keyTerm: [{ b: 'Database' }, ' means a searchable collection of academic articles, such as PsycINFO or Google Scholar.'],
    levels: {
      summary: [
        { type: 'p', text: 'Search Google Scholar and your library’s PsycINFO for “sleep” AND “memory,” and note any titles that look relevant.' },
        { type: 'tip', label: 'Try this', text: 'Aim for 10–15 possible studies — more than you need, so you can be choosy later.' },
      ],
      standard: [
        { type: 'p', text: 'Start broad, then narrow. Two databases are enough for this assignment.' },
        {
          type: 'ol',
          items: [
            'Search “sleep” AND “memory” in Google Scholar.',
            'Repeat the search in PsycINFO through your library website.',
            'Copy promising titles into one list. Don’t read them fully yet.',
          ],
        },
        { type: 'tip', label: 'Example search', text: '“sleep duration” AND “memory” AND “students”' },
      ],
      detailed: [
        {
          type: 'p',
          text: 'Start broad, then narrow. Two databases give you enough options without becoming overwhelming. At this stage you are collecting, not judging — that comes in the next stage.',
        },
        {
          type: 'ol',
          items: [
            'Search “sleep” AND “memory” in Google Scholar.',
            'Repeat the search in PsycINFO through your library website.',
            'Turn on the peer-reviewed filter and, if needed, limit results to the last ten years.',
            'Copy promising titles into one list. Don’t read them fully yet.',
          ],
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Too many results:' }, ' add “university students” or “college students.”'],
            [{ b: 'Too few results:' }, ' try “sleep quality,” “sleep loss,” or “learning.”'],
            [{ b: 'Keep a search log:' }, ' write down each search so you don’t repeat it.'],
          ],
        },
        { type: 'tip', label: 'Example search', text: '“sleep duration” AND (“memory recall” OR “memory consolidation”) AND “students”' },
      ],
    },
  },
  {
    id: 'screen',
    title: 'Check abstracts',
    preview: 'Read short summaries and keep only studies that fit your topic.',
    keyTerm: [{ b: 'Abstract' }, ' means the short summary at the top of a study — usually one paragraph.'],
    levels: {
      summary: [
        { type: 'p', text: 'Read each abstract and keep only studies that measure both sleep and memory.' },
        { type: 'tip', label: 'Try this', text: 'Mark each study “fits” or “doesn’t fit.” No notes yet.' },
      ],
      standard: [
        { type: 'p', text: 'An abstract lets you judge a study in about a minute, without reading the whole article.' },
        {
          type: 'ul',
          items: [
            [{ b: 'Who was studied?' }, ' Students or young adults fit best.'],
            [{ b: 'What was measured?' }, ' Look for both sleep and memory.'],
            [{ b: 'Is it peer-reviewed?' }, ' Check the database filter or the journal.'],
          ],
        },
        { type: 'tip', label: 'Example', text: 'A study of 120 university students that measured nightly sleep and word-recall scores is a strong fit.' },
      ],
      detailed: [
        { type: 'p', text: 'An abstract lets you judge a study in about a minute, without reading the whole article. Being strict here saves time later.' },
        {
          type: 'ul',
          items: [
            [{ b: 'Who was studied?' }, ' Students or young adults fit best.'],
            [{ b: 'What was measured?' }, ' Look for both sleep and memory.'],
            [{ b: 'Is it peer-reviewed?' }, ' Check the database filter or the journal.'],
            [{ b: 'Is it a study or a review?' }, ' Reviews summarise many studies — useful background, but count them separately.'],
          ],
        },
        {
          type: 'p',
          text: 'If fewer than five studies fit, go back to the first stage with broader terms such as “sleep quality” or “learning.” This is a normal part of searching, not a sign you did it wrong.',
        },
        { type: 'tip', label: 'Example', text: 'A study of 120 university students that measured nightly sleep and word-recall scores is a strong fit.' },
      ],
    },
  },
  {
    id: 'save',
    title: 'Save and note your five sources',
    preview: 'Keep the five best studies with one line on why each fits.',
    keyTerm: [{ b: 'Citation' }, ' means the details — authors, year, title, journal — needed to find a source again.'],
    levels: {
      summary: [
        { type: 'p', text: 'Pick the five studies that fit best and save each with one sentence on why it fits.' },
        { type: 'tip', label: 'Try this', text: 'Use a simple table: citation · what it found · why it fits.' },
      ],
      standard: [
        { type: 'p', text: 'Choosing five strong studies is easier when you can compare them side by side.' },
        {
          type: 'ol',
          items: [
            'Rank the studies you marked “fits,” from most to least relevant.',
            'Keep the top five.',
            'Write one line for each: what the study found and why it helps your topic.',
          ],
        },
        { type: 'tip', label: 'Example note', text: 'Students who slept less than six hours recalled fewer words — supports a link between sleep duration and memory.' },
      ],
      detailed: [
        { type: 'p', text: 'Choosing five strong studies is easier when you can compare them side by side. A short note now will save you rereading later.' },
        {
          type: 'ol',
          items: [
            'Rank the studies you marked “fits,” from most to least relevant.',
            'Keep the top five.',
            'Write one line for each: what the study found and why it helps your topic.',
            'Save the full citation now, in the style your course uses.',
          ],
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Variety:' }, ' a mix of recent studies and one well-cited older study gives a fuller picture.'],
            [{ b: 'Disagreement is useful:' }, ' a study with a different result can make your paper stronger.'],
          ],
        },
        { type: 'tip', label: 'Example note', text: 'Students who slept less than six hours recalled fewer words — supports a link between sleep duration and memory.' },
      ],
    },
  },
]
