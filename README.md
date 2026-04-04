🎓 LessonLift

"There's only one of me and 32 of you."
— Every teacher, everywhere

LessonLift is an AI-powered classroom materials generator that turns one lesson plan into a complete, differentiated learning pack — in under 30 seconds. Upload once. Reach every learner.

The Problem
Teachers are extraordinary. But they're working with impossible constraints.
The average teacher spends 10+ hours per week outside the classroom creating materials — worksheets, summaries, practice tests — for students who all learn at different levels. Some students need concepts broken down with analogies and simple language. Some are ready to go far deeper than the textbook ever will. Most are somewhere in between.
The result? Teachers default to one-size-fits-all materials, hoping the middle holds. Struggling students fall further behind. Advanced students disengage. And the teacher — who genuinely cares about all 32 of them — runs out of hours.
Differentiated instruction is proven to work. It's just never been this fast.

What LessonLift Does
A teacher uploads her lesson plan. LessonLift reads it, extracts the key concepts, and generates 12 fully differentiated documents across 3 learner tiers — all in under 30 seconds.
Walk me through itOn levelGo deeper📖 Lesson SummarySimple language, analogies, bolded key termsClean, organized written summaryDense, nuanced, ends with a challenge question📝 WorksheetFill-in-the-blank with word bank, matchingFill-in-the-blank, short answerAdvanced blanks, short answer, open-ended extension📋 Practice SetMostly multiple choice, simple phrasingMix of multiple choice and short answerShort answer, why/how questions, broader connections🔑 Answer KeyComplete teacher answer keyComplete teacher answer keyComplete teacher answer key
No student is labeled. No student feels singled out. The tiers are named for learning preferences, not ability levels. Every kid gets what they actually need.

Features
📤 Flexible Input
Upload a lesson plan as a PDF or Word doc — or just type a topic and grade level. LessonLift handles both.
🔍 Smart Review Step
Before generating all 12 documents, LessonLift extracts the lesson topic, grade level, key concepts, and teacher information for review. The teacher can edit anything inline before confirming.
📄 Full-Screen Document Preview
Click any document card to open a full-screen preview with the complete, beautifully rendered content. Flip between all three tiers instantly — watching the same lesson explained three different ways in real time is the moment that makes this product click.
✏️ Editable Documents
Every document is fully editable directly in the preview — like a Google Doc. Click in, change a sentence, fix a word, personalize anything the AI generated.
💬 Natural Language Refinement
A chat input lives at the bottom of every preview. Type instructions like:

"Make this simpler and add more analogies"
"Add a section on the water cycle"
"Make the practice questions harder"

Single-document changes update the preview instantly. Multi-document changes close the modal and pulse the affected cards on the results page so the teacher can see exactly what changed.
🔄 Per-Card Regeneration
Not happy with one specific document? Hit the ↻ button on any card to regenerate just that one — without touching the rest.
📥 Flexible Downloads

Download any individual document as a formatted PDF
Download everything as a ZIP organized into Student_Materials/ and Teacher_Answer_Keys/
Hit Print All to open a clean print-ready view of all 9 student documents

🎨 Classroom-First Design
LessonLift doesn't look like a SaaS dashboard. It looks like a well-decorated classroom — warm cream backgrounds, pastel tier colors, rounded fonts, pennant banners. Built for teachers, not developers.

How It Works
LessonLift uses the Anthropic API (claude-sonnet-4-20250514) across four sequential generation calls:
Upload / Topic Input
        ↓
Call 1: Extract metadata + generate 3 lesson summaries
        ↓
Review Step (teacher edits topic, grade, key concepts)
        ↓
Calls 2-4 (parallel): Generate worksheets, practice sets, answer keys
        ↓
Results page: 12 documents, fully interactive
The two-stage generation pipeline ensures that worksheets and practice sets are always derived from their corresponding summaries — so Tier A materials are internally consistent, Tier B materials are internally consistent, and so on. Nothing feels disconnected.

Tech Stack
LayerTechnologyFrameworkNext.js 14 (App Router)StylingTailwind CSS + CSS variablesFontsFredoka One, Nunito, Caveat (Google Fonts)AIAnthropic API — claude-sonnet-4-20250514File Parsingpdf-parse, mammothPDF GenerationjsPDFZIP DownloadsJSZip + file-saverConfetticanvas-confettiMarkdownreact-markdownHostingVercel

Getting Started
Prerequisites

Node.js 18+
An Anthropic API key (get one here)

Installation
bash# Clone the repository
git clone https://github.com/arushis1212/lesson-lift.git
cd lesson-lift

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your Anthropic API key to .env.local

# Run the development server
npm run dev
Open http://localhost:3000 and upload a lesson plan.
Environment Variables
envANTHROPIC_API_KEY=your_api_key_here

Project Structure
/app
  /page.tsx                  ← Upload page
  /review/page.tsx           ← Review & edit extracted metadata
  /results/page.tsx          ← 12-document results grid
  /api/generate/route.ts     ← Metadata + lesson summaries
  /api/worksheets/route.ts   ← Differentiated worksheets
  /api/practice/route.ts     ← Practice sets
  /api/answerkeys/route.ts   ← Teacher answer keys
  /api/chat/route.ts         ← Natural language refinement
  /api/regenerate/route.ts   ← Single document regeneration
/components
  /UploadZone.tsx            ← Drag-and-drop file upload
  /TopicInput.tsx            ← Topic + grade text input
  /DocumentCard.tsx          ← Results grid card
  /PreviewModal.tsx          ← Full-screen preview + tier flipper + chat
  /LoadingState.tsx          ← Animated loading screens
  /BuntingBanner.tsx         ← Decorative SVG pennant banner
  /AtAGlance.tsx             ← Lesson metadata strip
/lib
  /anthropic.ts              ← Claude API logic
  /parseFile.ts              ← PDF and .docx extraction
  /generatePDF.ts            ← jsPDF document generation
  /generateZip.ts            ← ZIP assembly

The Vision
LessonLift is built on a simple belief: the best teachers in the world shouldn't have to choose between their own wellbeing and reaching every student in their classroom.
Differentiated instruction has been proven to improve outcomes for students across the ability spectrum. The reason it doesn't happen consistently isn't lack of will — it's lack of time. A tool that eliminates that constraint doesn't just save teachers a Sunday afternoon. It changes what's possible in the classroom on Monday morning.
No teacher left burned out. No student left behind.

Built At
This project was built during a hackathon using the Anthropic API.

License
MIT
