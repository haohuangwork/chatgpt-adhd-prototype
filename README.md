# ChatGPT prototype for university students with ADHD

An interactive, high-fidelity web prototype of three redesigned ChatGPT interactions for an Inclusive Design course project:

- **A1 — Clarify Support Intent:** an optional, skippable question about what help the student wants right now.
- **B2 + B1 — Adjustable Guidance:** a section overview first, then Summary / Standard / Detailed inside any section the student opens.
- **B3 — Ask in Context:** select a passage, ask about it in a side chat, then close the side chat and return to the same place.

Everything runs locally with prepared responses. No API key and no AI model are involved.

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
| **P02** | Wait for the thinking indicator (*Reading your assignment → Thinking about how to help*). Choose **Find a first step**. Optionally choose a familiarity level, e.g. **I'm new to this**. Click **Submit**. (Or click **Skip**.) | The question appears in one card. Chosen options get a filled radio and a darker border. **Submit** stays grey until you pick a support goal; familiarity is optional. Skip is always available. |
| **P03** | Wait about two seconds (*Thinking about what you need → Organizing the guidance → Writing*). | A one-line summary of your choice with **Edit answer** and a short line explaining what it does. Then an intro ending in a bold **Next step:**, and the three sections in one card, with the first section already open at Summary. |
| **P04** | Open **2. Choose a research question**. | The section opens at **Summary**. The detail control appears next to its heading. Section 1 stays open as well. |
| **P05** | Choose **Detailed**. | Only this section changes. Its header does not move. |
| **P06** | Drag to select *"peer-reviewed studies about sleep duration and memory recall"* in step 4 ("Check"). | A toolbar appears with **Ask ChatGPT \| Ask in Context**. |
| **P07** | Click **Ask in Context**, then ask *"How can I tell if there are enough sources?"* (or click the suggested question). | A side panel shows the quoted passage, your question, and an answer. The passage stays highlighted in the response. |
| **P08** | Close the panel with **×**, **Back to reading**, or **Esc**. | The highlight goes away. The response is in the same place, the section is still Detailed, and keyboard focus returns to the passage. |

## Demo 2 — a detailed request (assess before acting)

Demo 2 shows what should happen when the student already says what they need. Click **Demo 2 · Detailed request** on the start screen. It sends:

> *"I’m new to psychology and need to find five peer-reviewed sources on sleep and memory by Friday. Can you give me a step-by-step plan?"*

| Step | You should see | Why |
|---|---|---|
| 1. The system assesses the request | **No A1 question.** The reply opens with **How I understood your request**: *What you need* (find peer-reviewed sources with a step-by-step plan), *Topic* (sleep and memory), *Experience* (new to psychology), *Requirements* (5 peer-reviewed sources · due Friday). Each line quotes the student's own words as evidence. | The student already said what kind of help they want, so asking first wouldn't change the answer. The card explains this in one sentence. |
| 2. Gaps are handled, not asked about | Under **Not in your message**: *Which databases your library has* → "I’ll suggest common ones." | Missing details that don't change the answer much get a sensible default instead of a question. |
| 3. The answer follows the stated need | **Plan: 5 peer-reviewed sources by Friday**, in three stages (Search two databases · Check abstracts · Save and note your five sources), with the same Summary / Standard / Detailed controls. Each stage starts with a key term because the student said they're new. | The response follows what the student asked for. Familiarity was inferred, so key terms appear without asking. |
| 4. Unstated needs are offered in the conversation | The reply ends with one sentence: *"If something else is getting in the way, I can also help you decide which study to read first, help you fit these stages into short sessions before Friday, or show you how to check whether a source is peer-reviewed. Or just carry on — there’s nothing you need to choose."* | The stated need may not be the real obstacle (prioritising, time, judging sources). The offers are inline links in a sentence, not a set of options the student has to choose from, so they can be ignored. Following one posts it as the student's message and gets a short reply. |
| 5. The interpretation can be corrected | **Edit** opens the A1 form pre-filled (*Other: Find peer-reviewed sources…*, *I'm new to this*). **Cancel** returns to the card. Choosing a different goal switches to the getting-started guidance. | The system's judgement is visible and the student keeps control. |

Demo 1 also ends with the same kind of inline offer (break the first step into five-minute pieces, compare two topic ideas, explain a word).

**How the judgement is simulated** (`src/content/assess.ts`): `assessRequest` checks four things: goal, topic, familiarity, and requirements (number of sources, deadline). It records what was found and the words that support it. It asks the A1 question **only when the goal is unknown**, because that is the gap that changes the whole answer. Missing familiarity, topic, or requirements are low-impact and get defaults. If a broad request reveals familiarity (*"I'm new to this. Can you help me get started?"*), A1 still appears, but *I'm new to this* is already selected and marked "pre-selected from your message". A real product would make this judgement with a model; the prototype uses visible, deterministic rules so the demo is repeatable.

### Alternative paths to show

- **Skip A1:** click **Skip**. You get general guidance and a "Clarification skipped" summary with **Add what you need**.
- **Change your choice before submitting:** select different goals or familiarity levels, or press **Clear**. Nothing is sent until you click Submit.
- **Change it afterwards:** click **Edit answer** (or **Add what you need**). The intro, next step, and "Suggested start" badge update, and sections you opened keep their detail level.
- **Describe your own need:** click **Other**. A text field appears inside that option and gets focus; type your need. You can also type into the main composer while the question is showing.
- **Specific but short first request:** type *"Can you help me narrow my topic for this paper?"*. A1 doesn't appear. The **How I understood your request** card shows *Help me narrow a topic*, and lists the topic and familiarity under *Not in your message* with the defaults used. Then comes the narrowing guidance.
- **Collapse and reopen** a section. It keeps the detail level you chose. **Open all sections** lets you read the whole response at once.
- **Switch detail levels** repeatedly, with different levels in different sections.
- **Open and close the side chat without sending anything.**
- **Ask more than one question in the side chat.** If you reopen the same passage, the earlier thread is still there.
- **Continue in main chat:** in the side chat, ask *"How should I plan the whole paper?"*. A quiet suggestion offers **Continue in main chat** or **Keep it here**. Continuing closes the panel and posts the question in the main conversation with a "From side chat" note.
- **Keyboard only:** each passage has an Ask-in-Context button that appears on focus or hover (always visible on touch screens). Tab to it and press Enter.
- **Narrow screens (< 900 px):** the side chat becomes a full-height drawer with **Back to reading**. The rest of the page is inert while it is open.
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

**A1:** `assessRequest` (`src/content/assess.ts`) checks whether the first message says what kind of help is wanted; see Demo 2 above. Broad requests get the clarifying question inside the assistant's reply. Choices are native radio inputs styled as option cards and radio rows (refined Figma screens). The chosen goal and familiarity feed into `guidanceIntro`, which sets the intro, the suggested next step, the "Suggested start" badge, and whether sections begin with a key term.

**B2 + B1:** each section is an `h3 > button[aria-expanded][aria-controls]` disclosure that controls a `role=region`. The detail control is a native radio group styled like the Chat/Work control from the current ChatGPT interface, and it only changes that section's `level`. Each level is written separately in `scenario.ts`; it isn't the same text cut shorter. Before a toggle or level change, the section header's offset in the scroll area is recorded and then restored in a layout effect, so the header doesn't move.

**B3:** every piece of AI text is rendered as a `Passage` with `data-passage-id`. `SelectionToolbar` maps the browser selection back to a passage and character offsets. Opening the side chat records the passage's position in the scroll area. A layout effect puts it back after the layout changes on open and on close, then moves focus back to the passage's button. The highlight is a `<mark>` rendered from the stored offsets. Bold text inside a passage is split correctly.

**Responses** are deterministic. Keyword matching picks a prepared reply, and anything unrecognised gets a reply that says plainly what the prototype can't do.

See [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) for the plan written before building (reference audit, state diagram, component table, and the 20 interaction decisions).

---

## Interaction decisions made during development

These add to the decisions table in the plan.

1. **A1 sits inside the assistant's reply**, not in a modal. It asks one main question. Familiarity is a row of small chips marked **Optional** and never required.
2. **Submit + Skip instead of submitting on click.** You can see and change your selection before anything happens (spec: "Users may edit their choice before continuing"). Submit becomes active only once a support goal is chosen; Skip is an outlined secondary button beside it, so it doesn't look like the default choice.
3. **A1 shrinks to a summary with Edit answer** once answered, with one line explaining that it reopens the question and updates the guidance below. The student can change their mind later without the form staying open.
4. **The goal changes emphasis, not structure.** Every intent gets the same three sections. Only the intro, next step, "Suggested start" badge, and key-term notes change. This keeps one consistent scenario and shows the choice made a difference.
5. **Summary is the default level, and the first section starts open.** The detail control sits next to the section heading, and sections open independently. Following the Figma refinement, the first section opens automatically so the reply doesn't start as three closed rows. **Open all sections** lets the whole response be read in one go.
6. **No automatic scrolling** except right after a message the student sent. New guidance is announced through a polite live region and does not take focus.
7. **Side chat width:** `clamp(340px, 33%, 460px)` on desktop. Below 900 px it becomes a modal drawer.
8. **Anchor highlight** stays while the side chat is open and is removed on close (spec default). It uses a blue background *and* an underline, so it doesn't rely on colour alone.
9. **Keyboard alternative to selection:** one button per passage, revealed on focus or hover, which opens the side chat with the whole passage quoted.
10. **Broad-question suggestion:** a quiet inline box under the reply with **Continue in main chat** / **Keep it here**. The prototype never moves the question on its own.
11. **"Ask ChatGPT" is kept in the selection toolbar** because the B3 concept shows it next to Ask in Context. It quotes the passage into the main composer, as current ChatGPT does.
12. **Assess before acting; ask only when the gap matters.** The A1 question appears only when the request doesn't say what kind of help is wanted. Otherwise the reply starts with **How I understood your request**: what was understood, the student's own words as evidence, what was missing and the default used, and **Edit**. The student isn't interrupted and can still correct the system.
13. **Responses take a moment, and show it** (Figma feedback). An orbiting indicator with step labels (*Reading your assignment → Thinking about how to help*) runs for 1.4–2.6 s, then the reply appears in a short staggered sequence instead of all at once.
14. **No separate "Suggested next step" box** (Figma feedback). The next step is a bold-labelled sentence at the end of the intro, so the reply has one fewer component to scan.
15. **Follow the stated need; offer the possible unstated one.** The response answers what was asked. Other possible obstacles are offered as inline links inside one closing sentence, ending with "there’s nothing you need to choose", rather than as option cards. This avoids diagnosing the student or adding another decision.
16. **Suggested questions** appear in an empty side chat so the student doesn't have to come up with a question from nothing. Typing a question is always possible too.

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
- Focus moves into the side chat when it opens and returns to the originating passage when it closes. After A1 is submitted, focus moves to its summary.
- Reading position is kept exactly when the side chat opens and closes (same scroll offset, at desktop and phone sizes).
- Contrast for text and token pairs: 4.7–15:1. Rail icons are 3.07:1, which meets the 3:1 minimum for non-text graphics.
- With `prefers-reduced-motion`, animations (including the thinking orbit, shimmer, and staggered reveal) are switched off and the thinking delay drops to 0.5 s.
- No horizontal scrolling at 375 px.

These checks are not a formal WCAG audit and were not done with real screen-reader users.

---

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
