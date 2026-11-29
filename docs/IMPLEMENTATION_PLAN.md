# Implementation Plan — ChatGPT prototype for students with ADHD

Written before implementation, after inspecting the Figma references through the Figma MCP connection.

## A. Reference audit

### What was inspected

| Reference | Node(s) | How it was inspected |
|---|---|---|
| A — Current ChatGPT interface | `179:371` `ChatGPT_now_initialState` | Full design context (layout code, tokens, 14 icon assets) + screenshot |
| B — OpenAI official community file | Desktop web frame `2161:56101`, `🎨 Color` page, `🔤 Typography` page | Screenshots + page listing. Iconography / Spacing / Core components pages were listed but not opened in detail. |
| C — Working plan | `181:107` | Full node metadata (all text of the plan) |
| C — A1, B2, B1, B3 concepts | `181:236`, `181:397`, `181:572`, `181:749` | Screenshots |

### Reused from Reference A (highest visual priority)

- **Shell:** 52 px icon rail (`#f9f9f9`) on the left, a 1 px `rgba(0,0,0,.1)` divider, and a main canvas (`#fcfcfc`) with a 16 px left radius and a soft `0 4px 16px rgba(0,0,0,.05)` shadow.
- **Header:** 52 px tall, centred Chat / Work segmented control (224 × 36, pill, white active thumb with 1 px border and `0 1px 6px rgba(0,0,0,.05)`), temporary-chat icon at the right.
- **Composer:** 768 px max width, white, 28 px radius, layered shadow `0 0 0 1px rgba(0,0,0,.04), 0 2px 8px rgba(0,0,0,.04), 0 4px 80px 8px rgba(0,0,0,.02)`; `+` button at bottom-left, model label ("GPT-6.2 Sol · Medium"), dictate icon and a blue `#2c67c5` 36 px circular send/voice button at bottom-right. Grey `#f3f3f3` utility tray under the composer (Choose project / Files / Plugins).
- **Empty state:** "What should we work on?" at 24 px, centred above the composer. Footer disclaimer at 12 px.
- **Icons:** the 14 SVG icons from the frame are downloaded and used in place.

### Reused from Reference B (foundations)

- **Typography (web):** SF Pro; heading2 24/28 600, heading3 18/26 600, body 16/26 400|600 (−0.4 px), body‑small 14/18 400|600 (−0.3 px), caption 12/16 (−0.1 px).
- **Color (light):** bg primary `#FFFFFF`, secondary `#E8E8E8`, tertiary `#F3F3F3`; text primary `#0D0D0D`, secondary `#5D5D5D`, tertiary `#8F8F8F`; accent blue `#0285FF`.
- **Conversation pattern:** right-aligned grey user bubble, unboxed assistant prose at ~16/26, a row of small icon actions under the assistant message.

### Differences between B (older) and A (current)

- B has a "ChatGPT 5 ▾" model title in the header and a single-line "Ask anything" composer; A uses the Chat/Work segmented control and a two-row composer with a utility tray. **A wins.**
- B's sidebar is a white rail with OpenAI logo; A's rail is `#f9f9f9` with home/library/tasks/mentions/more/apps icons and profile avatar. **A wins.**
- A uses `#fcfcfc` as canvas; B uses pure white. **A wins**; white is kept for raised surfaces (composer, cards).
- **Contrast note:** B's tertiary text `#8F8F8F` is ~3.2:1 on `#fcfcfc`, which fails WCAG AA for normal text. It is kept only for non-essential decoration; meaningful secondary text uses `#5D5D5D` (~6.6:1). Placeholder text uses `#737373` (~4.7:1).

### Not reproduced

- Work‑mode utility tray (Choose project, Files, Plugins, Open desktop app). The demo runs in Chat mode, so the tray is omitted rather than shown with invented behaviour. Other non-scenario controls (rail items, dictate, voice, temporary chat) are rendered for fidelity and announced as "not part of this prototype".
- The Chat/Work control switches only its visual state; Chat mode is the demo mode.

## B. Interaction architecture

```
Empty state ──type request──▶ P01 user message
                                 │
                                 ▼
         ┌─── request is broad? (keyword heuristic) ───┐
         │ yes                                          │ no (specific need stated)
         ▼                                              ▼
 A1 card (in assistant turn)                     Guidance generated directly
   goal: Understand / First step /               (intent inferred from text)
         Narrow topic / Something else (+text)
   familiarity (optional, secondary)
   [Continue]  [Skip for now]
         │                      │
         │ choose + Continue    │ Skip
         ▼                      ▼
 A1 collapses into a one-line summary chip with "Edit"  (edit reopens it in place)
         │
         ▼
 B2 response: short intro tailored to intent/familiarity + 3 collapsed sections
   ├─ toggle any section (independent)  ── B1 detail control appears in header
   │     Standard (default) ⇄ Summary ⇄ Detailed (per section)
   │
   └─ select text in any section → floating "Ask in Context" toolbar
      or keyboard: per-paragraph "Ask about this passage" button
         ▼
 B3 side panel (right, ~1/3 width; drawer on narrow screens)
   quoted excerpt (anchor highlight stays in main response while open)
   side conversation (multiple turns)
   broad question detected → inline, dismissible "Continue in main chat" suggestion
   close (×, Esc, "Back to reading") → highlight removed, scroll restored,
   focus returns to originating passage button / section
```

## C. Component architecture

| Component | Responsibility | State |
|---|---|---|
| `AppShell` | rail + header + main/side layout | none (layout) |
| `SideRail`, `HeaderBar`, `ModeToggle` | Reference A navigation | `ModeToggle`: local visual mode |
| `Composer` | reusable composer (main + side chat variants) | controlled value via props |
| `UserMessage`, `AssistantMessage` | conversation turns + action row | none |
| `SupportIntentPrompt` (A1) | goal radio group, free text, familiarity radio group, Continue / Skip | draft local; committed to store |
| `IntentSummary` | collapsed A1 result with Edit | none |
| `GuidanceResponse` (B2) | intro + list of `GuidanceSection` | reads store |
| `GuidanceSection` (B2+B1) | disclosure button, preview, `DetailLevelControl`, body | `expanded`, `level` in store |
| `DetailLevelControl` (B1) | 3-option radio-style segmented control | in store |
| `SelectableContent` + `SelectionToolbar` (B3) | detects text selection inside response, shows floating "Ask in Context" | selection in store |
| `PassageAskButton` | keyboard alternative per passage | — |
| `ContextPanel` (B3) | heading, close, `SourceExcerpt`, thread, composer, "Continue in main chat" | thread in store |
| `SourceExcerpt` | quoted text + "Jump to passage" | — |

**State** lives in one `useReducer` store (`ConversationProvider`) holding: initial request, intent `{goal, customGoal, familiarity, skipped}`, A1 status, main messages, section map `{id → {expanded, level}}`, context `{open, excerpt, sourceId, thread, scrollTop, returnFocusId}`. Content is deterministic data in `src/content/`.

## D. Open interaction decisions

| # | Uncertainty | Recommendation / implementation assumption | Why |
|---|---|---|---|
| 1 | When does A1 trigger? | Simple heuristic: request is broad unless it names a specific need (e.g. "narrow", "first step", "explain the assignment", "sources"). Demo request always triggers. | Spec: don't interrupt every request. |
| 2 | Where does A1 live? | Inside the assistant turn, not a modal. | Keeps it conversational; no forced onboarding. |
| 3 | Familiarity presentation | Secondary, optional row of small chips under the goal list, labelled "Optional". Never required to Continue. | Spec recommends secondary optional control. |
| 4 | Does selecting a goal submit immediately? | No. Selection is visible; "Continue" submits. "Skip for now" is always available. | Allows editing before continuing; supports agency. |
| 5 | Editing after submit | Collapsed summary chip with "Edit"; editing regenerates the guidance intro and section emphasis but keeps section expand/level state. | Users may change their mind without losing place. |
| 6 | How intent shapes the response | Intro sentence + "Suggested first step" line + one section marked "Suggested start" based on goal; familiarity adjusts wording (defines terms for "new"). Sections stay the same three. | Keeps scenario coherent while showing influence. |
| 7 | Default detail level | Standard when a section first opens (revised from Summary). | Co-design: the student starts from Standard. |
| 8 | Detail selector placement | Inside expanded section, right of the heading row (stacks below on narrow screens). | Close to the content it controls. |
| 9 | Multiple sections open? | Yes, independent expansion. | Spec default; student control. |
| 10 | Scroll on level change | No auto-scroll. Section header stays anchored (we compensate if content above changes height). | Spec: no jumping. |
| 11 | Selection scope for Ask in Context | Only text inside assistant guidance sections. Toolbar appears above the selection; Esc dismisses. | Avoids hijacking selection elsewhere. |
| 12 | Keyboard alternative | Each paragraph/bullet in an expanded section has an "Ask about this" icon button revealed on focus/hover (always visible on touch). | Feature does not depend on mouse selection. | *Later revised: shown on keyboard focus only; no hover icon.*
| 13 | Panel width | ~1/3 of content area (min 340, max 440 px) on desktop; full-height drawer under 900 px. | Spec default. |
| 14 | Highlight lifecycle | Anchor highlight visible while panel is open; removed on close. | Spec default. |
| 15 | Broad-question detection | Keyword heuristic (e.g. "whole paper", "outline", "plan", "next step", "start writing"); shows a quiet suggestion row with "Continue in main chat" + "Keep here". Never redirects automatically. | Spec: no speculative auto-redirect. |
| 16 | What "Continue in main chat" does | Closes panel, adds the question as a user message in the main chat with a short "From side chat" reference, and a prepared response. Side-chat thread is kept if reopened for the same passage. | Explicit, user-initiated transfer only. |
| 17 | Out-of-scope free text | Transparent response: "This prototype has prepared answers for the sleep-and-memory scenario…" plus the closest relevant hint. | No pretense of general AI. |
| 18 | Typing animation | Short "thinking" indicator (600 ms) then content; disabled under `prefers-reduced-motion`. | Realism without slowing demo. |
| 19 | Focus on new assistant response | Not moved automatically; announced through a polite live region. | Spec: no unnecessary auto-focus. |
| 20 | Reset | The rail's Home button (and a Restart icon in the header on phones) restarts the demo; reloading the page also resets it. | Repeatable demos for presentation. |

## Addendum — assess before acting (added after the first build)

| # | Uncertainty | Implementation |
|---|---|---|
| 21 | When should A1 appear for a detailed request? | `assessRequest` (src/content/assess.ts) checks goal, topic, familiarity, and requirements. It asks only if the goal is unknown, because that gap changes the whole answer. Other gaps get stated defaults. |
| 22 | How does the student see the system's judgement? | The **How I understood your request** card lists each understood item with the student's words as evidence, a "Not in your message" list with the defaults used, and **Change**. |
| 23 | Stated need vs. possible underlying need | Answer the stated need. Offer two or three related follow-ups as inline links in one closing sentence ("…there’s nothing you need to choose"), not as option cards. |
| 24 | Demo entry points | The start screen offers Demo 1 (broad → A1) and Demo 2 (detailed → understanding card + sources plan). |

