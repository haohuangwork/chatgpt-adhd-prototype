# ChatGPT prototype for university students with ADHD

An interactive, high-fidelity web prototype of three redesigned ChatGPT interactions for an Inclusive Design course project:

- **A1 — Clarify Support Intent:** an optional, skippable question about what help the student wants right now.
- **B2 + B1 — Adjustable Guidance:** a section overview first, then Summary / Standard / Detailed inside any section the student opens.
- **B3 — Ask in Context:** select a passage, ask about it in a side chat, then close the side chat and return to the same place.

**Live demo:** https://haohuangwork.github.io/chatgpt-adhd-prototype/ (deployed from `main` with GitHub Pages).

Everything runs in the browser with prepared responses. No API key and no AI model are involved.

> All assignment content is an illustrative sample for this demo, not a real course requirement. The design directions came from secondary research, an expert interview, an accessibility evaluation, and one co-design session. They have **not** been validated through usability testing.

---

## Run it

Requires Node 22+.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. For the intended layout, use a desktop window about 1440–1568 px wide.

```bash
npm run build
```

`npm run build` type-checks and writes a static site to `dist/`, which any static host can serve.

To restart the demo, use the **Home** icon at the top of the left rail (on phones, the ↻ icon in the header). Reloading the page also resets it.

---

## Demonstrating the happy path (P01–P08)

| State | Do this | You should see |
|---|---|---|
| **P01** | Click **Demo 1 · Broad request** under the composer, or type *"Here is my research paper assignment. Can you help me get started?"* and press Enter. The sample assignment is already attached. | Your message, with an attachment card you can expand to read the sample instructions. |
| **P02** | Wait for the thinking orb (*Reading your assignment → Thinking about how to help*). Step 1 of 2: choose **Find a first step**, click **Next**. Step 2 of 2: optionally choose **I'm new to this**, click **Show guidance**. (Or **Skip** in step 1, or **Skip** in step 2.) | Two short steps in one card, labelled *Step 1 of 2* / *Step 2 of 2*. **Next** stays grey until a support goal is chosen; *Other* needs text. Step 2 is optional; **Back** keeps your choices. |
| **P03** | Wait about two seconds. The orb switches from *thinking* to *working* (*Thinking about what you need → Organizing the guidance → Writing*). | A one-line summary of your choice. Then an intro ending in a bold **Next step:** that names a section, and the three sections listed directly in the reply (thin lines appear around a section only while it is open). The section the next step points to is open at Standard and marked **(Recommended)**; for *Find a first step* that is section 1. |
| **P04** | Open **2. Choose a research question**. Switch it to **Summary**. | The section opens at **Standard** (a paragraph, four numbered steps and an example). Summary is a single sentence plus a small step diagram. Section 1 stays open as well. |
| **P05** | Change it to Detailed. | Only this section changes. It shows the full reasoning (what makes the question strong, what to check, how to adjust it) and ends with a **Terms in this section** list (*population*, *variable*, *memory recall*…). Its header does not move. |
| **P06** | Drag to select *"peer-reviewed studies about sleep duration and memory recall"* in step 4 ("Check"). | A toolbar appears with **Ask ChatGPT \| Start in side chat**. |
| **P07** | Click **Start in side chat**, then ask *"How can I tell if there are enough sources?"*. | A **Side Chat** card floats on the right. The page isn't split and the reply doesn't reflow; on wide screens the reply slides left so the card doesn't cover it. The selected text is tinted light blue in the reply and quoted above the card's *Ask follow-up* field. Every answer has a **Continue in main chat** button. |
| **P08** | Close the card with the **×** button (tooltip *Close side chat*) or **Esc**. | The reply is in the same place, the section is still Detailed, and keyboard focus returns to the source. The text you asked about keeps a **comment icon** in the right margin (*Reopen side chat*); hovering it tints the text, and clicking it reopens that side chat with its history. A side chat with only an unsent draft keeps a *Resume draft* icon; a blank one leaves nothing. |

## Demo 2 — a detailed request (assess before acting)

Demo 2 shows what should happen when the student already says what they need. Click **Demo 2 · Detailed request** on the start screen. It sends:

> *"I’m new to psychology and need to find five peer-reviewed sources on sleep and memory by Friday. Can you give me a step-by-step plan?"*

| Step | You should see | Why |
|---|---|---|
| 1. The system assesses the request | The thinking orb shows *Reading your request → Checking what you already told me → Organizing the plan*. **No A1 question.** When it finishes, that spot settles into one collapsed line: *Understood, 5 peer-reviewed sources, new to psychology, due Friday ›* (Figma 184:12120). Expanding it shows the same three steps: *Read your request* (what you need, topic, experience, requirements), *Checked what you didn't mention*, *Didn't ask a question first* (why), and **Edit support preferences**. | The student already said what kind of help they want, so asking first wouldn't change the answer. The line is collapsed so the answer stays the focus, but it names the key facts, so a misunderstanding is visible without opening it. |
| 2. Gaps are handled, not asked about | Under **Not in your message**: *Which databases your library has* → "I’ll suggest common ones." | Missing details that don't change the answer much get a sensible default instead of a question. |
| 3. The answer follows the stated need | **Plan: 5 peer-reviewed sources by Friday**, in three stages (Search two databases · Check abstracts · Save and note your five sources), with the same Summary / Standard / Detailed controls. Because the student said they're new, the intro points to the Detailed view, which lists the key terms for each stage. | The response follows what the student asked for. Familiarity was inferred, so the student isn't asked about it. |
| 4. Unstated needs are offered in the conversation | The reply ends with one sentence: *"If something else is getting in the way, I can also help you decide which study to read first, help you fit these stages into short sessions before Friday, or show you how to check whether a source is peer-reviewed. Or just carry on — there’s nothing you need to choose."* | The stated need may not be the real obstacle (prioritising, time, judging sources). The offers are inline links in a sentence, not a set of options the student has to choose from, so they can be ignored. Following one posts it as the student's message and gets a short reply. |
| 5. Support preferences can be changed | **Edit support preferences** (inside the expanded *Understood* line) opens one form with only the support goal and familiarity, pre-filled (*Other: Find peer-reviewed sources…*, *I'm new to this*). **Cancel** discards the change; **Update guidance** applies it, and the *Understood* line stays expandable so it can be edited again. Topic, source count and deadline are not editable and don't change. Choosing a different goal switches to the getting-started guidance. | The system's judgement is visible and the student keeps control. |

Demo 1 also ends with the same kind of inline offer (break the first step into five-minute pieces, compare two topic ideas, explain a word).

**How the judgement is simulated** (`src/content/assess.ts`): `assessRequest` checks four things: goal, topic, familiarity, and requirements (number of sources, deadline). It records what was found and the words that support it. It asks the A1 question **only when the goal is unknown**, because that is the gap that changes the whole answer. Missing familiarity, topic, or requirements are low-impact and get defaults. If a broad request reveals familiarity (*"I'm new to this. Can you help me get started?"*), A1 still appears, but *I'm new to this* is already selected and marked "pre-selected from your message". A real product would make this judgement with a model; the prototype uses visible, deterministic rules so the demo is repeatable.

### Alternative paths to show

- **Skip A1:** click **Skip** in step 1 (general guidance, "Clarification skipped"), or **Skip** in step 2 (keeps your goal, skips familiarity).
- **Change your choice before continuing:** select different options, or go **Back** from step 2. Nothing is applied until you click Show guidance.
- **Edit support preferences afterwards:** in Demo 1 the button sits on the summary row; in Demo 2 inside the expanded **Understood** line. It can be used repeatedly; the answer updates and sections keep their open state and detail level.
- **Describe your own need:** click **Other**. A text field appears inside that option and gets focus; type your need. You can also type into the main composer while the question is showing.
- **Specific but short first request:** type *"Can you help me narrow my topic for this paper?"*. A1 doesn't appear; the reply starts with **Understood, help me narrow a topic ›**, and expanding it lists the topic and familiarity under *Checked what you didn't mention* with the defaults used. Then comes the narrowing guidance.
- **Collapse and reopen** a section. It keeps the detail level you chose. **Open all sections** lets you read the whole response at once.
- **Switch detail levels** repeatedly, with different levels in different sections.
- **Open and close the side chat without typing anything** — nothing is kept and no icon is added.
- **Ask more than one question in the side chat.** If you reopen the same passage, the earlier thread is still there.
- **Continue in main chat:** under any side-chat answer. The question continues in the main conversation marked *Continued from Side Chat*, with the quoted text and earlier side-chat questions, so a follow-up like *"Can you give me an example?"* is answered in context. The side chat keeps its history.
- **Keyboard only:** pressing Tab inside a reply reaches a "Start a side chat about this passage" button after each passage. It is invisible to mouse users (no hover icon, per design review) and appears only when focused. On touch screens, long-press to select text; the toolbar appears when the selection settles.
- **Narrow screens (< 900 px):** the side chat is a bottom sheet (80% height) over a dimmed page. Close it with the × button, Esc, or by tapping the page above it. The rest of the page is inert while it is open.
- **Out-of-scope questions** (e.g. *"What is the capital of France?"*) get a plain statement that the prototype only has prepared answers for this scenario.

---

## How it works

```
src/
  content/
    types.ts         Block / Rich text model, levels, goal + familiarity types
    assess.ts        Simulated "assess before acting": assessRequest, response model per variant,
                     in-dialogue extension offers
    sourcesPlan.ts   Demo 2 response: three stages × three detail levels
    scenario.ts      All demo content: sample assignment, A1 options, 3 sections × 3 levels,
                     intent-based intros, prepared side-chat and main-chat replies, trigger heuristics
  state/store.tsx    One useReducer store + action helpers (send, submit/skip intent, toggle section,
                     set level, open/close context, side-chat turns, continue in main)
  components/
    shell/           AppShell, SideRail, HeaderBar, MainColumn (scroll + focus restoration)
    chat/            Composer (main + side variants), UserMessage, AssistantMessage, AssignmentCard
    a1/              SupportIntentPrompt (form + summary), RequestUnderstanding (Demo 2 card)
    guidance/        GuidanceResponse, GuidanceSection (B2 disclosure + B1 detail control)
    context/         SelectionToolbar, ContextPanel (B3)
    content/         ContentBlocks + Passage (selectable text, keyboard Ask button, anchor highlight)
    ui/              SegmentedControl, IconButton, FigmaIcon
```

**Shared state** (`state/store.tsx`) holds the initial request, the support goal, custom goal text, familiarity, whether A1 was skipped, the main conversation, each section's `{expanded, level}`, the selected excerpt and its character offsets, one side-chat thread per excerpt, whether the side chat is open, the reading position (anchor passage and its offset in the scroll area), and which element gets focus back on close.

**A1:** `assessRequest` (`src/content/assess.ts`) checks whether the first message says what kind of help is wanted; see Demo 2 above. Broad requests get the clarifying question inside the assistant's reply. Choices are native radio inputs styled as option cards and radio rows (refined Figma screens). The chosen goal and familiarity feed into `guidanceIntro`, which sets the intro, the next step, which section is open and marked (Recommended), and whether the intro points new students to the Detailed view.

**B2 + B1:** each section is an `h3 > button[aria-expanded][aria-controls]` disclosure that controls a `role=region`. The detail control is a native radio group styled like the Chat/Work control from the current ChatGPT interface, and it only changes that section's `level`. Each level is written separately in `scenario.ts`; it isn't the same text cut shorter. Before a toggle or level change, the section header's offset in the scroll area is recorded and then restored in a layout effect, so the header doesn't move.

**B3:** every piece of AI text is rendered as a `Passage` with `data-passage-id`. `SelectionToolbar` maps the browser selection back to a passage and character offsets. Opening the side chat records the passage's position in the scroll area. A layout effect puts it back after the layout changes on open and on close, then moves focus back to the passage's button. The highlight is a `<mark>` rendered from the stored offsets. Bold text inside a passage is split correctly.

**Responses** are deterministic. Keyword matching picks a prepared reply, and anything unrecognised gets a reply that says plainly what the prototype can't do.

See [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) for the plan written before building (reference audit, state diagram, component table, and the 20 interaction decisions).

---

## Interaction decisions made during development

These add to the decisions table in the plan.

1. **A1 sits inside the assistant's reply**, not in a modal. It asks one main question. Familiarity is a row of small chips marked **Optional** and never required.
2. **Two steps instead of submitting on click.** Step 1 asks only for the support goal (Skip / Next); step 2 asks the optional familiarity question (Back / Skip / Show guidance). One decision per screen, and the choice can be changed before anything happens.
3. **A1 shrinks to a one-line summary** once answered, with **Edit support preferences**. Editing is limited to the support goal and familiarity — it is not a general requirements editor. Focus returns to the summary when the form closes.
4. **The goal changes emphasis, not structure.** Every intent gets the same three sections. Only the intro, next step, recommended (default-open) section, and key-term notes change. This keeps one consistent scenario and shows the choice made a difference.
5. **Standard is the default level, and the recommended section starts open.** In co-design, the participant said she starts from Standard and switches to Summary or Detailed as needed. The detail control sits next to the section heading, and sections open independently. Following the Figma refinement, the first section opens automatically so the reply doesn't start as three closed rows. **Open all sections** lets the whole response be read in one go.
6. **No automatic scrolling** except right after a message the student sent. New guidance is announced through a polite live region and does not take focus.
7. **Floating side chat** (Figma 184:10913): a 385px card (340px below 1440px wide) floating on the right instead of a column that splits the page. The reply slides sideways, never reflowed, so the reading position cannot change, and keeps a 16px gap from the card (margin icons included) from about 1280px up. On narrower desktop widths the card may overlap the reply's right edge.
8. **Asked text stays findable** (Figma 184:11421). While the side chat is open, its text is tinted (`#e5f2fc` with a `#047cd8` underline). After closing, only a comment icon in the margin remains; hovering the icon or the text brings the tint back, and clicking either reopens the thread (a drag to select text does not). The icon is a real button, so keyboard users can reach it.
9. **Keyboard alternative to selection:** one button per passage that appears only on keyboard focus (the hover icon was removed in design review), opening the side chat with the whole passage quoted.
10. **Continue in main chat under every answer.** The student decides when a side question should become part of the main conversation; the prototype no longer guesses whether a question is "broad".
11. **"Ask ChatGPT" is kept in the selection toolbar** because the B3 concept shows it next to the side-chat action. The side-chat action is labelled **Start in side chat** (design review), with no icons, a 12px radius, and 12px inner spacing. It quotes the passage into the main composer, as current ChatGPT does.
12. **Assess before acting; ask only when the gap matters.** The A1 question appears only when the request doesn't say what kind of help is wanted. Otherwise the thinking orb's steps settle into a collapsed *Understood …* line naming the key facts (collapsed by default so the answer stays the focus). Expanding it shows each step, what was missing and the default used, and **Edit support preferences**.
13. **Responses take a moment, and show it** (Figma feedback). A [Thinking Orbs](https://libraries.dev/orbs) animation with step labels runs for 1.4–2.6 s: the *thinking* orb while the request is being understood, the *working* orb while a structured answer is built. The reply then appears in a short staggered sequence instead of all at once. With reduced motion the orb shows a single still frame.
14. **No white card around the sections** (design review). They sit directly in the reply like the rest of ChatGPT's text. Thin lines appear only around an expanded section, marking where its content starts and ends; collapsed sections have none. On hover, only the chevron gets a tint, though the whole row stays clickable. Hovering asked text tints only the text; the margin icon has its own grey hover.
15. **No separate boxes for "Next step" or "Try this"** (Figma feedback). The next step is a bold-labelled sentence that names the section it belongs to ("In section 2 below, Choose a research question, …"), and that section is the one opened by default and marked **(Recommended)**, so the two read as one instruction.
16. **Three levels that really differ** (design review, Figma 184:12050, and co-design with a student with ADHD). *Summary* is one sentence plus a small table or step diagram. In co-design, the participant said she skips bullet-only summaries because they lose context, but would read a short paragraph, so Summary keeps a full sentence rather than bullets; the diagram adds the structure at a glance. It was first about three lines, but then read almost like Standard, so it was cut to one sentence to make the difference obvious. *Standard* is a normal AI reply (a paragraph, steps and an example) and is the default. Its list has as many steps as the task really has — two for comparing topics, four for writing a research question, none for saving sources — rather than always three, so the sections don’t all share one shape. *Detailed* is the full reasoning, and ends with a **Terms in this section** glossary inside the section. The participant said she opens Detailed mainly to look up unfamiliar terms, and suggested a glossary rather than long text. This replaced the separate "Key term" box, which readers found unclear.
17. **No all-caps labels.** Labels use sentence case (e.g. "Demo 1 · Broad request"); all-caps eyebrow labels read as generic, AI-generated UI.
18. **Follow the stated need; offer the possible unstated one.** The response answers what was asked. Other possible obstacles are offered as inline links inside one closing sentence, ending with "there’s nothing you need to choose", rather than as option cards. This avoids diagnosing the student or adding another decision.
19. **The side chat starts empty** (design review). No intro text or suggested questions — the quoted passage sits above the *Ask follow-up* field and the student types their own question.
20. **Close, keep only what has content** (Figma 184:10913). The side chat's top-right × closes it, using the Figma *icon / x, crossed* asset. A blank side chat (no messages, no non-blank draft) is discarded; one with a draft keeps a *Resume draft* icon; one with messages keeps a *Reopen side chat* icon even when its input is empty. Each side chat keeps its own draft, for this page session only. The quote is always shown, with no × to remove it.
21. **The paragraph side-chat button stays clickable while focused.** It used to show and accept clicks only while `:focus-visible`; a mouse press can move focus or drop that state (Safari moves focus off buttons on mousedown), so the button became `pointer-events:none` mid-click and the click was lost. It now uses `:focus` and does not move focus on mousedown.

---

## How the Figma references shaped the visuals

All of the references below were viewed through the Figma MCP connection.

- **Current ChatGPT interface (`ChatGPT_now_initialState`, 179:371):** the full design context was used. It set the 52 px icon rail on `#f9f9f9`, the `#fcfcfc` canvas with its 16 px left radius and shadow, the 52 px header with the centred Chat/Work control (white raised thumb on a grey track), the composer (28 px radius, layered shadow, `+`, model label, dictate, blue `#2c67c5` voice/send button), the "What should we work on?" empty state, and the footer disclaimer. Its icons were downloaded into `src/assets/figma/` and are used as they are.
- **OpenAI Apps in ChatGPT community file:** from screenshots of the Color and Typography pages and the desktop-web example. It set the type scale (heading2 24/28, heading3 18/26, body 16/26, body-small 14, caption 12/16, with SF Pro and its letter-spacing), the light-mode text and surface colours, the right-aligned grey user bubble, plain unboxed assistant text, and the copy/rate row under replies. Its older header (model title) and single-line composer were **not** used, because the current interface takes priority.
- **Project concepts (181:107 plan, A1 181:236, B2 181:397, B1 181:572, B3 181:749):** these set the content and behaviour: A1's option cards, B2's numbered collapsible sections, B1's three-option control, and B3's quoted excerpt, side chat, and "Ask ChatGPT | Ask in Context" toolbar. B1's placeholder text was replaced with properly written content for each level.
- **Not inspected in detail:** the Iconography, Spacing, and Core Components pages of the OpenAI file were listed but not opened. Icons the Figma frame didn't include (chevrons, close, send arrow, quote) come from `lucide-react`, chosen for a similar outline style.
- **Contrast adjustment:** the official tertiary text colour `#8F8F8F` is about 3.2:1 on the canvas, which fails AA for body text. It is only used for decoration here. Meaningful secondary text uses `#5D5D5D` (6.4:1), and placeholders use `#737373` (4.7:1).

---

## Accessibility checks performed

These were checked by hand in Chromium at 1440 × 900 and 375 × 812:

- The whole happy path works with the keyboard alone: radio groups respond to arrow keys, the disclosures to Enter, the detail control to arrow keys, the passage Ask buttons to Enter, and the side chat closes with Esc.
- Focus is visible on every control (2 px `#2c67c5` outline).
- Focus moves into the side chat when it opens and returns to the source when it is closed (the passage's button, or the side chat's margin icon if it was kept). After A1 is submitted, focus moves to its summary.
- Reading position is kept exactly when the side chat opens and closes (same scroll offset, at desktop and phone sizes).
- Contrast for text and token pairs: 4.7–15:1. Rail icons are 3.07:1, which meets the 3:1 minimum for non-text graphics.
- With `prefers-reduced-motion`, animations are switched off (the orb draws one still frame; shimmer and staggered reveal stop) and the thinking delay drops to 0.5 s.
- No horizontal scrolling at 375 px.

These checks are not a formal WCAG audit and were not done with real screen-reader users.

---

## Credits

- Thinking indicator: [`thinking-orbs`](https://libraries.dev/orbs) 0.3.2 by Jakub Antalik, MIT License. The prototype uses two sphere states at 32px: `searching` (a dotted globe) for *thinking* and `working` (particles on tilted orbits) for *working*.
- Icons: exported from the Figma references; extra outline icons from `lucide-react`.

## Limitations

- **No real AI.** Replies come from keyword matching against prepared content. Questions outside the scenario get a plain statement that the prototype can't answer them.
- **Only one scenario.** Another assignment or topic would show the same sleep-and-memory content.
- **The assessment is rule-based**, not a model. It recognises a fixed set of phrasings for needs (find sources, narrow, first step, explain the assignment), familiarity (*I'm new to…*, *familiar with…*), the number of sources, and deadlines. A detailed request phrased differently can still get the A1 question. Only the sleep-and-memory topic is recognised.
- **Extension offers are fixed per response type**, not generated from the request.
- **Selections that span several passages** quote all the selected text but only highlight the part in the first passage.
- **Side-chat threads** are stored per exact excerpt. Selecting slightly different text starts a new thread.
- **Nothing is saved.** A page reload resets the demo, and there's no conversation history.
- **Inactive controls:** Work mode, Library, Tasks, Mentions, More, Apps, the profile menu, temporary chat, dictation, and voice are shown so the interface looks like the real one. They are announced as "not part of this prototype".
- **Not tested** with screen readers other than checking the accessibility tree, and not tested in Safari or Firefox.
- **SF Pro** only displays on Apple devices. Other systems use system-ui.
