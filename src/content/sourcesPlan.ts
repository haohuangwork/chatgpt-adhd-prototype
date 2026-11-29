import type { SectionContent } from './types'

/**
 * Demo 2 response: a step-by-step plan for finding five peer-reviewed sources by Friday.
 * Same B2 + B1 structure and level rules as the getting-started guidance:
 * Summary = ~3-line paragraph + table/flow, Standard = paragraph + bullets + example (default),
 * Detailed = full reasoning + a "Terms in this section" glossary.
 * Illustrative content only.
 */
export const PLAN_SECTIONS: SectionContent[] = [
  {
    id: 'search',
    title: 'Search two databases',
    preview: 'Run a few keyword searches and collect possible studies.',
    levels: {
      summary: [
        {
          type: 'p',
          text: 'Search Google Scholar and PsycINFO for studies on sleep and memory, and list 10 to 15 titles without reading them yet. Start with “sleep” AND “memory” in Google Scholar.',
        },
        { type: 'flow', label: 'Searching at a glance', steps: ['Google Scholar', 'PsycINFO', 'List 10–15 titles'] },
      ],
      standard: [
        { type: 'p', text: 'Start broad, then narrow. Two databases are enough for this assignment, and at this stage you only collect titles.' },
        {
          type: 'ol',
          items: [
            'Search “sleep” AND “memory” in Google Scholar.',
            'Repeat the search in PsycINFO through your library website.',
            'Copy promising titles into one list. Don’t read them fully yet.',
          ],
        },
        { type: 'p', text: [{ b: 'Example search: ' }, '“sleep duration” AND “memory” AND “students”'] },
      ],
      detailed: [
        {
          type: 'glossary',
          label: 'Terms in this section',
          items: [
            ['Database', 'A searchable collection of academic articles.'],
            ['PsycINFO', 'A psychology database, usually free through your university library.'],
            ['Peer-reviewed', 'Checked by other researchers before a journal published it.'],
            ['AND / OR', 'AND finds studies with both terms; OR accepts either one.'],
          ],
        },
        {
          type: 'p',
          text: 'Google Scholar covers many subjects and is good for a first look; PsycINFO goes deeper into psychology research. Start broad, then narrow. At this stage you are collecting, not judging — that comes in the next stage.',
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
        {
          type: 'p',
          text: [{ b: 'Combining terms: ' }, 'use OR inside brackets to catch related wording, for example “sleep duration” AND (“memory recall” OR “memory consolidation”).'],
        },
      ],
    },
  },
  {
    id: 'screen',
    title: 'Check abstracts',
    preview: 'Read short summaries and keep only studies that fit your topic.',
    levels: {
      summary: [
        {
          type: 'p',
          text: 'Read the short summary of each study and keep only those that look at students and measure both sleep and memory. Mark each one “fits” or “doesn’t fit” — about a minute per study.',
        },
        { type: 'flow', label: 'Three checks per study', steps: ['Who was studied?', 'Sleep and memory measured?', 'Peer-reviewed?'] },
      ],
      standard: [
        { type: 'p', text: 'An abstract lets you judge a study in about a minute, without reading the whole article. Ask three questions:' },
        {
          type: 'ul',
          items: [
            [{ b: 'Who was studied?' }, ' Students or young adults fit best.'],
            [{ b: 'What was measured?' }, ' Look for both sleep and memory.'],
            [{ b: 'Is it peer-reviewed?' }, ' Check the database filter or the journal.'],
          ],
        },
        { type: 'p', text: [{ b: 'Example: ' }, 'A study of 120 university students that measured nightly sleep and word-recall scores is a strong fit.'] },
      ],
      detailed: [
        {
          type: 'glossary',
          label: 'Terms in this section',
          items: [
            ['Abstract', 'The one-paragraph summary at the top of a study.'],
            ['Peer-reviewed', 'Checked by other researchers before a journal published it.'],
            ['Review', 'An article that summarises many earlier studies instead of running a new one.'],
          ],
        },
        {
          type: 'p',
          text: 'An abstract tells you who was studied, what was measured, and the main finding, so you can judge a study in about a minute. Being strict here saves time later.',
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Who was studied?' }, ' Students or young adults fit best; studies of children or older adults are harder to apply.'],
            [{ b: 'What was measured?' }, ' Look for both sleep (for example, hours per night) and memory (for example, a recall test).'],
            [{ b: 'Is it peer-reviewed?' }, ' Check the database filter or the journal.'],
            [{ b: 'Is it a study or a review?' }, ' A review is useful background, but count it separately from your five studies.'],
          ],
        },
        {
          type: 'p',
          text: 'If fewer than five studies fit, go back to the first stage with broader terms such as “sleep quality” or “learning.” This is a normal part of searching, not a sign you did it wrong.',
        },
        { type: 'p', text: [{ b: 'Example: ' }, 'A study of 120 university students that measured nightly sleep and word-recall scores is a strong fit.'] },
      ],
    },
  },
  {
    id: 'save',
    title: 'Save and note your five sources',
    preview: 'Keep the five best studies with one line on why each fits.',
    levels: {
      summary: [
        {
          type: 'p',
          text: 'Keep the five studies that fit best, each with one sentence on what it found and why it helps. Start a table with three columns: citation, what it found, and why it fits.',
        },
        {
          type: 'table',
          label: 'Source table example',
          head: ['Citation', 'What it found', 'Why it fits'],
          rows: [['Author (Year)', 'Less sleep, fewer words recalled', 'Links sleep duration to memory']],
        },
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
        {
          type: 'p',
          text: [{ b: 'Example note: ' }, 'Students who slept less than six hours recalled fewer words — supports a link between sleep duration and memory.'],
        },
      ],
      detailed: [
        {
          type: 'glossary',
          label: 'Terms in this section',
          items: [
            ['Citation', 'The authors, year, title, and journal needed to find a source again.'],
            ['Citation style', 'The format your course uses for citations, such as APA.'],
            ['Reference list', 'The list of all sources at the end of your paper.'],
          ],
        },
        {
          type: 'p',
          text: 'Choosing five strong studies is easier when you can compare them side by side. A short note now saves rereading later, and saving the citation now saves time when you write your reference list.',
        },
        {
          type: 'ol',
          items: [
            'Rank the studies you marked “fits,” from most to least relevant.',
            'Keep the top five.',
            'Write one line for each: what the study found and why it helps your topic.',
            'Save the full citation now, in the citation style your course uses.',
          ],
        },
        {
          type: 'ul',
          items: [
            [{ b: 'Variety:' }, ' a mix of recent studies and one well-cited older study gives a fuller picture.'],
            [{ b: 'Disagreement is useful:' }, ' a study with a different result can make your paper stronger.'],
          ],
        },
        {
          type: 'p',
          text: [{ b: 'Example note: ' }, 'Students who slept less than six hours recalled fewer words — supports a link between sleep duration and memory.'],
        },
      ],
    },
  },
]
