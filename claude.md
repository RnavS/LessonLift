# LessonLift — claude.md

You are building **LessonLift**, a web app that helps teachers generate differentiated learning materials from a single lesson plan upload. Read this entire file before writing any code. This is the complete and final spec — build everything described here.

---

## What This App Does

A teacher uploads a lesson plan (PDF or .docx) OR types a topic directly. The app uses the Anthropic API to generate 12 documents across 4 document types, each in 3 tiers:

- **3 Lesson Summaries** (Tier A / B / C)
- **3 Worksheets** (Tier A / B / C) — fill-in-the-blank, word banks, matching
- **3 Practice Sets** (Tier A / B / C) — multiple choice, short answer, application
- **3 Answer Keys** (Tier A / B / C) — teacher-facing, covers worksheet + practice set answers

After generation, the teacher can:
- **Preview any document full screen** and flip between tiers instantly
- **Chat with her materials** to refine them in natural language

---

## Stack

- **Framework**: Next.js (App Router)
- **Styling**: Tailwind CSS + custom CSS variables
- **Fonts**: Google Fonts — Fredoka One (display), Nunito (body/UI), Caveat (tier labels)
- **File parsing**: `pdf-parse` for PDFs, `mammoth` for .docx
- **AI**: Anthropic API (`claude-sonnet-4-20250514`)
- **PDF generation**: `jsPDF`
- **ZIP download**: `jszip` + `file-saver`
- **Confetti**: `canvas-confetti`
- **Markdown rendering**: `react-markdown` — for rendering generated content in preview modal and chat
- **Animations**: Tailwind transitions + custom CSS keyframes

---

## File Structure

```
/app
  /page.tsx                  ← Upload page (home)
  /review/page.tsx           ← Review step page
  /results/page.tsx          ← Output page with grid + chat panel
  /api/generate/route.ts     ← Call 1: metadata + summaries
  /api/worksheets/route.ts   ← Call 2: worksheets
  /api/practice/route.ts     ← Call 3: practice sets
  /api/answerkeys/route.ts   ← Call 4: answer keys
  /api/regenerate/route.ts   ← Regenerate single document
  /api/chat/route.ts         ← Chat within preview modal
/components
  /UploadZone.tsx            ← Drag-and-drop upload
  /TopicInput.tsx            ← Text input alternative
  /DocumentCard.tsx          ← Card with regenerate button
  /PreviewModal.tsx          ← Full screen preview with tier flipper
  /ChatPanel.tsx             ← Chat interface on results page
  /LoadingState.tsx          ← Animated loading screen
  /BuntingBanner.tsx         ← Decorative SVG pennant banner
  /AtAGlance.tsx             ← Editable at-a-glance strip
/lib
  /anthropic.ts              ← All Claude API logic
  /parseFile.ts              ← PDF and .docx extraction
  /generatePDF.ts            ← jsPDF generation
  /generateZip.ts            ← ZIP assembly
/styles
  /globals.css               ← CSS variables, fonts, base styles
```

---

## Design System

### Color Palette

```css
:root {
  --bg:           #FDFAF6;
  --card-bg:      #FFFEF9;
  --text:         #2D2D2D;
  --text-muted:   #7A7060;
  --border:       #E8E0D5;

  --tier-a:       #F2A7BB;
  --tier-a-light: #FDE8EE;
  --tier-b:       #C4B5F4;
  --tier-b-light: #EDE9FF;
  --tier-c:       #A8D5B5;
  --tier-c-light: #E4F4EA;

  --cta:          #F9D56E;
  --cta-hover:    #F5C842;
}
```

### Typography

```css
@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700;800&family=Caveat:wght@600&display=swap');

--font-display: 'Fredoka One', cursive;
--font-body:    'Nunito', sans-serif;
--font-label:   'Caveat', cursive;
```

### Spacing & Shape

- Border radius: `1rem` cards, `0.75rem` buttons, `0.5rem` inputs
- Card border: `2px dashed var(--border)`
- Card shadow: `4px 4px 0px rgba(0,0,0,0.06)`
- Page max-width: `1100px` centered (results page: full width with chat panel)
- Section padding: `3rem` vertical, `1.5rem` horizontal

---

## Full User Flow

```
Upload page
  → teacher uploads file OR types topic + grade
  → fills optional context box
  → clicks Generate

Loading state (Call 1 runs)
  → metadata + summaries generated

Review step
  → teacher sees editable at-a-glance
  → clicks "Looks good, generate my materials"

Loading state (Calls 2, 3, 4 run)
  → worksheets, practice sets, answer keys generated

Results page
  → confetti burst on load
  → 12 document cards in 4 rows × 3 columns
  → chat panel fixed on right side
  → click any card → full screen preview modal with tier flipper
  → chat to refine any document
  → download PDF per card
  → download all ZIP
  → print all button
```

---

## Page Specs

### Page 1: Upload Page (`/`)

1. **Bunting banner** — SVG pennant flags in tier colors across the top
2. **Hero** — `LessonLift` in Fredoka One, tagline, ✏️ ⭐ 🍎 icons
3. **Two input tabs:**
   - Tab 1: Drag-and-drop upload zone (dashed border, pencil icon)
   - Tab 2: Topic text input + grade level dropdown
4. **Teacher context box** — optional textarea, "Any extra context for your class?", placeholder: "e.g. My lower level students need lots of analogies, advanced students love real-world connections..."
5. **Generate button** — golden yellow, full width, disabled until input provided
6. **How it works** — 3-step pastel cards

---

### Loading States

**Version 1** (after Generate, Call 1 running):
- "Reading your lesson plan..." with pencil animation

**Version 2** (after Review confirmed, Calls 2/3/4 running):
- Rotating messages: "Crafting summaries...", "Building worksheets...", "Writing practice sets...", "Creating answer keys...", "Almost ready!"

Both: pastel background, centered, warm, NO plain spinner.

---

### Page 2: Review Step (`/review`)

1. **Header**: "Does this look right? ✏️" in Fredoka One
2. **Editable at-a-glance card:**
   - Topic — inline editable
   - Grade level — editable dropdown
   - Key concepts — editable pill tags (click X to remove, type to add)
   - Teacher name — auto-detected from lesson plan if present
   - Subject — auto-detected
3. **"Looks good, generate my materials!"** — golden yellow CTA
4. **"Start over"** link

---

### Page 3: Results Page (`/results`)

**Layout: full width, no sidebar**
1. Confetti burst on load (`canvas-confetti`, warm colors, fires once)
2. **Success header**: "Your materials are ready! 🎉" in Fredoka One
3. **Action bar**: "Download All (ZIP)" (golden yellow) + "Print All" (secondary)
4. **At-a-glance strip** — read-only: topic, key concepts, grade level, "12 documents across 3 tiers"

**Document grid — 4 rows × 3 columns:**

Each row has a **full-width section header** above it:
- "📖 Lesson Summaries" in Nunito 800 with thin decorative divider line
- "📝 Worksheets"
- "📋 Practice Sets"
- "🔑 Answer Keys"

Each column = one tier (A = pink, B = lavender, C = sage green)

**Each document card:**
- Background: `var(--tier-x-light)`
- Top color ribbon in corner (triangle, tier color)
- Header line: document type label (Nunito 700) + ↻ regenerate icon inline to the right — NEVER hidden behind ribbon
- Tier label in Caveat font, tier color — NO tooltip on hover, just the label
- **One static description line** (not generated content, not fading):
  - Summary A: "A simplified summary with analogies and bolded key terms."
  - Summary B: "A clear, organized written version of the lesson."
  - Summary C: "A dense summary with extensions for deeper readers."
  - Worksheet A: "Fill-in-the-blank with word bank and matching exercises."
  - Worksheet B: "Fill-in-the-blank and short answer, no word bank."
  - Worksheet C: "Advanced blanks, short answer, and an extension prompt."
  - Practice A: "Mostly multiple choice, simple phrasing, tests recall."
  - Practice B: "Mix of multiple choice and short answer."
  - Practice C: "Short answer and application, why/how questions."
  - Answer Key A/B/C: "Complete answers for the worksheet and practice set."
- **"Download PDF"** button — golden yellow, full width, bottom of card
- Dashed border, offset shadow

**Clicking any card** → opens PreviewModal

---

## Preview Modal (PreviewModal.tsx)

Full screen overlay when any document card is clicked. This is where the teacher reads, browses, and refines her materials — all in one place.

**Layout (top to bottom):**
- Dark semi-transparent backdrop (`rgba(0,0,0,0.5)`)
- Centered modal, `max-width: 800px`, warm white background, rounded corners, tall enough to show content + chat
- Close button (×) top right

**Header:**
- Document type (e.g. "Lesson Summary") in Fredoka One
- **Tier flipper tabs** — three pill tabs side by side:
  `[ Walk me through it ]  [ On level ]  [ Go deeper ]`
  - Active tab: filled with tier color
  - Inactive: outline style
  - Clicking a tab switches content instantly — no loading, content already in state

**Content area:**
- Render full document content using `react-markdown`
- Bold key terms render as `<strong>`
- Worksheet: word bank in a box, fill-in-the-blank with underlines, matching as two columns
- Practice set: numbered questions, lettered options, blank lines for short answer
- Scrollable if content is long
- Warm background, Nunito font, generous padding

**Chat bar (bottom of modal, always visible):**
- Thin divider line above it
- Single-line input with send button (golden yellow arrow)
- Placeholder: "Refine this document... e.g. make this simpler, add more analogies"
- Small label above: "✨ Refine with AI"

**How modal chat works:**
- Teacher types an instruction while looking at the document content
- Hits enter → POST to `/api/chat` with: instruction + current document content + tier + metadata
- If instruction affects only THIS document (e.g. "make this simpler", "add a real world example"):
  → Regenerate just this document
  → Modal content updates instantly with new version
  → Active tier tab stays selected
  → Brief success message: "Updated! ✓"
- If instruction affects MULTIPLE documents (e.g. "update all summaries", "change grade level to 5th"):
  → Modal closes automatically
  → All affected cards on results page pulse/highlight in their tier color
  → Toast notification: "Updated 3 documents ✓"
  → Teacher can click any pulsing card to open modal and verify
- Chat does NOT maintain a visible history inside the modal — just the input bar
- Loading state: input disabled + subtle spinner while regenerating

**Footer:**
- "Download PDF" button for currently viewed tier
- Tier color accent matches active tab

---

## Chat (inside PreviewModal only — no separate chat panel on results page)

There is NO standalone chat panel or sidebar on the results page. The results page is clean — just the document grid. All AI refinement happens inside the preview modal while the teacher is looking at her content.

See PreviewModal section above for full chat spec.

**Example instructions and expected behavior:**
- "Make this simpler" → regenerates current doc/tier only, modal updates
- "Add more analogies" → regenerates current doc/tier only, modal updates  
- "Add more analogies to all summaries" → modal closes, all 3 summary cards pulse
- "Make Tier A across everything easier" → modal closes, all Tier A docs pulse
- "Change grade level to 5th grade" → modal closes, all 12 docs regenerate and pulse

---

## API Architecture

### Call 1 — Metadata + Summaries
**Route**: `POST /api/generate`

```typescript
// System prompt
`You are an expert educator specializing in differentiated instruction.
Return ONLY valid JSON, no preamble, no markdown.`

// User prompt
`${inputType === 'file'
  ? `Here is the lesson plan:\n${lessonPlanText}`
  : `Create a comprehensive lesson on: ${topic} for ${gradeLevel} students.`}

${teacherContext ? `Teacher context — follow closely:\n${teacherContext}` : ''}

Return JSON:
{
  "metadata": {
    "topic": "...",
    "gradeLevel": "...",
    "teacherName": "...",
    "subject": "...",
    "keyConcepts": ["...", "...", "...", "...", "..."]
  },
  "summaryA": { "label": "Walk me through it", "content": "..." },
  "summaryB": { "label": "On level", "content": "..." },
  "summaryC": { "label": "Go deeper", "content": "..." }
}

Summary A: 300-500 words, simple language, real-world analogies, key terms **bolded**.
Summary B: 300-500 words, clean and organized.
Summary C: 300-500 words, dense, connects to bigger ideas, ends with Go further: challenge question.`
```

---

### Call 2 — Worksheets
**Route**: `POST /api/worksheets`

```typescript
// User prompt
`Summaries:
A: ${summaryA}
B: ${summaryB}
C: ${summaryC}
${teacherContext ? `Teacher context: ${teacherContext}` : ''}

Return JSON:
{
  "worksheetA": {
    "label": "Walk me through it",
    "wordBank": ["word1", "word2", "word3", "word4", "word5", "word6"],
    "exercises": [
      { "type": "fill_in_the_blank", "instruction": "...", "sentences": ["Plants use _______ to make food."] },
      { "type": "matching", "instruction": "...", "pairs": [{ "term": "...", "definition": "..." }] }
    ]
  },
  "worksheetB": {
    "label": "On level",
    "exercises": [
      { "type": "fill_in_the_blank", "instruction": "...", "sentences": ["..."] },
      { "type": "short_answer", "instruction": "...", "questions": ["..."] }
    ]
  },
  "worksheetC": {
    "label": "Go deeper",
    "exercises": [
      { "type": "fill_in_the_blank", "instruction": "...", "sentences": ["..."] },
      { "type": "short_answer", "instruction": "...", "questions": ["..."] },
      { "type": "extension", "instruction": "Think about it.", "prompt": "..." }
    ]
  }
}`
```

---

### Call 3 — Practice Sets
**Route**: `POST /api/practice`

```typescript
// User prompt
`Summaries:
A: ${summaryA}
B: ${summaryB}
C: ${summaryC}
${teacherContext ? `Teacher context: ${teacherContext}` : ''}

Return JSON:
{
  "practiceA": {
    "label": "Walk me through it",
    "questions": [
      { "type": "multiple_choice", "question": "...", "options": ["A) ...", "B) ...", "C) ...", "D) ..."], "answer": "A" }
    ]
  },
  "practiceB": { "label": "On level", "questions": [] },
  "practiceC": { "label": "Go deeper", "questions": [] }
}

A: 8-10 questions, mostly multiple choice, simple, tests recall.
B: 8-10 questions, mix of multiple choice and short answer.
C: 8-10 questions, mostly short answer, why/how, one broader connection question.`
```

---

### Call 4 — Answer Keys
**Route**: `POST /api/answerkeys`

```typescript
// User prompt
`Worksheets and practice sets:
WORKSHEET A: ${worksheetA}
WORKSHEET B: ${worksheetB}
WORKSHEET C: ${worksheetC}
PRACTICE A: ${practiceA}
PRACTICE B: ${practiceB}
PRACTICE C: ${practiceC}

Return JSON:
{
  "answerKeyA": {
    "label": "Walk me through it",
    "worksheetAnswers": [
      { "type": "fill_in_the_blank", "answers": ["photosynthesis", "sunlight"] },
      { "type": "matching", "answers": [{ "term": "...", "definition": "..." }] }
    ],
    "practiceAnswers": [{ "question": "...", "answer": "..." }]
  },
  "answerKeyB": { ... },
  "answerKeyC": { ... }
}`
```

---

### Chat Route
**Route**: `POST /api/chat`

```typescript
// Input
{
  instruction: string,        // teacher's natural language instruction
  currentDocuments: object,   // all current document content
  metadata: object,           // topic, grade, key concepts etc
  chatHistory: array          // previous messages for context
}

// System prompt
`You are an intelligent teaching assistant helping a teacher refine their classroom materials.
The teacher will give you a natural language instruction to modify their generated documents.
Determine which documents need to be updated based on the instruction.
Return ONLY valid JSON, no preamble, no markdown.`

// User prompt
`Current materials:
${JSON.stringify(currentDocuments)}

Metadata: ${JSON.stringify(metadata)}

Teacher instruction: "${instruction}"

Determine which documents to update and return them regenerated.
Return JSON:
{
  "message": "...",         // friendly confirmation of what was changed, e.g. "Updated Worksheet A to be simpler ✓"
  "updatedDocs": {
    // only include documents that changed, using same keys as original
    // e.g. "worksheetA": { ... } if only worksheet A was updated
    // e.g. "summaryA": {...}, "summaryB": {...}, "summaryC": {...} if all summaries updated
  }
}`
```

---

### Regenerate Single Document
**Route**: `POST /api/regenerate`

Input: `{ docType, tier, summaries, teacherContext, metadata }`

Returns single regenerated document. Card updates in place with pulse animation.

---

### Error Handling
- File parsing fails: "We couldn't read that file — try a PDF or Word doc"
- Any API call fails: "Something went wrong — please try again"
- Never show raw errors

---

## PDF Generation (jsPDF)

Every PDF:
- **Color accent bar** at top (tier color, 6px tall) — ensure 20px padding below before any text starts
- **Header block**: "LessonLift" small top left, document type bold large, tier label in Caveat-style italic
- **Class info**: "Teacher: [name] | Subject: [subject] | Grade: [grade]" (only if detected)
- **Name/Date line**: `Name: _________________ Date: _________________`
- **Body**: clean, readable, 12pt, generous line spacing
- **Footer**: "Generated by LessonLift" small muted, page number right-aligned

**Worksheet PDFs:**
- Word bank in rounded box at top
- Fill-in-the-blank with actual `_______` underlines
- Matching as two-column table
- Numbered sections with clear headings

**Practice Set PDFs:**
- Numbered questions
- Multiple choice options indented and lettered
- 3-4 blank lines below short answer questions

**Answer Key PDFs:**
- "ANSWER KEY — TEACHER COPY" banner in tier color at top
- Same structure as student doc for easy reference

---

## State Management

Use `sessionStorage`:
- After Call 1: `{ metadata, summaries, teacherContext, inputType }`
- After Review: updated metadata
- After Calls 2/3/4: full results `{ metadata, summaries, worksheets, practices, answerKeys }`
- Chat updates documents in React state in real time — modal content re-renders, no page reload

---

## ZIP Structure

```
LessonLift_Materials.zip
  /Student_Materials
    ├── Summary_A_Walk_Me_Through_It.pdf
    ├── Summary_B_On_Level.pdf
    ├── Summary_C_Go_Deeper.pdf
    ├── Worksheet_A_Walk_Me_Through_It.pdf
    ├── Worksheet_B_On_Level.pdf
    ├── Worksheet_C_Go_Deeper.pdf
    ├── Practice_A_Walk_Me_Through_It.pdf
    ├── Practice_B_On_Level.pdf
    └── Practice_C_Go_Deeper.pdf
  /Teacher_Answer_Keys
    ├── Answer_Key_A.pdf
    ├── Answer_Key_B.pdf
    └── Answer_Key_C.pdf
```

---

## Print View

- Opens new tab with all 9 student docs sequential
- Clean white background, no UI chrome
- Each doc starts on new page (`page-break-before: always`)
- Print dialog opens automatically
- Answer keys NOT included

---

## Confetti

```javascript
import confetti from 'canvas-confetti'

// Fire once on results page mount
confetti({
  particleCount: 120,
  spread: 80,
  colors: ['#F2A7BB', '#C4B5F4', '#A8D5B5', '#F9D56E'],
  origin: { y: 0.6 }
})
```

---

## Tone & Copy Rules

- Warm, never corporate
- Written by someone who genuinely respects teachers
- No edtech jargon
- Short UI labels — design does the heavy lifting

---

## What NOT to Build

- No user accounts or auth
- No database — fully stateless
- No dark mode
- No mobile optimization
- No flashcards
- No student-facing portal (V2)
- No adaptive logic (V2)
- NO tier tooltips on hover — removed entirely

---

## Definition of Done (Hackathon)

- [ ] Upload PDF/.docx OR type topic + grade
- [ ] Optional teacher context injected into all prompts
- [ ] Review step with editable at-a-glance
- [ ] Confetti on results page load (once)
- [ ] 12 document cards in 4×3 grid with section headers above each row
- [ ] Static one-line description on each card (no preview content, no fade)
- [ ] Regenerate ↻ icon inline next to document type label, never hidden
- [ ] NO tier tooltips
- [ ] Click any card → full screen preview modal opens
- [ ] Tier flipper tabs in modal switch content instantly
- [ ] NO chat panel or sidebar on results page — results page is clean grid only
- [ ] Chat input bar lives at bottom of preview modal
- [ ] Single-doc instructions update modal content instantly
- [ ] Multi-doc instructions close modal and pulse affected cards on results page
- [ ] Toast notification confirms what was updated
- [ ] Each doc downloads as properly formatted PDF (accent bar never overlaps text)
- [ ] Answer keys have TEACHER COPY banner
- [ ] Download All ZIP with Student_Materials and Teacher_Answer_Keys folders
- [ ] Print All opens clean print view
- [ ] End-to-end demo runs without errors
