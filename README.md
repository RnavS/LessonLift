# 🎓 LessonLift

> *"There's only one of me and 32 of you."*
> — Every teacher, everywhere

**LessonLift** is an AI-powered classroom materials generator that turns one lesson plan into a complete, differentiated learning pack — in under 30 seconds. Upload once. Reach every learner.

---

## The Problem

Teachers are extraordinary. But they're working with impossible constraints.

The average teacher spends **10+ hours per week** outside the classroom creating materials — worksheets, summaries, practice tests — for students who all learn at different levels. Some students need concepts broken down with analogies and simple language. Some are ready to go far deeper than the textbook ever will. Most are somewhere in between.

The result? Teachers default to one-size-fits-all materials, hoping the middle holds. Struggling students fall further behind. Advanced students disengage. And the teacher — who genuinely cares about all 32 of them — runs out of hours.

**Differentiated instruction is proven to work. It's just never been this fast.**

---

## What LessonLift Does

A teacher uploads her lesson plan. LessonLift reads it, extracts the key concepts, and generates **12 fully differentiated documents** across 3 learner tiers — all in under 30 seconds.

| | Walk me through it | On level | Go deeper |
|---|---|---|---|
| 📖 **Lesson Summary** | Simple language, analogies, bolded key terms | Clean, organized written summary | Dense, nuanced, ends with a challenge question |
| 📝 **Worksheet** | Fill-in-the-blank with word bank, matching | Fill-in-the-blank, short answer | Advanced blanks, short answer, open-ended extension |
| 📋 **Practice Set** | Mostly multiple choice, simple phrasing | Mix of multiple choice and short answer | Short answer, why/how questions, broader connections |
| 🔑 **Answer Key** | Complete teacher answer key | Complete teacher answer key | Complete teacher answer key |

No student is labeled. No student feels singled out. The tiers are named for learning preferences, not ability levels. Every kid gets what they actually need.

---

## Features

**📤 Flexible Input**
Upload a lesson plan as a PDF or Word doc — or just type a topic and grade level.

**🔍 Smart Review Step**
Before generating, LessonLift extracts the topic, grade level, key concepts, and teacher info for review. Edit anything inline before confirming.

**📄 Full-Screen Document Preview**
Click any card to open a full-screen preview. Flip between all three tiers instantly — watching the same lesson explained three different ways in real time is the moment that makes this product click.

**✏️ Editable Documents**
Every document is fully editable directly in the preview — like a Google Doc. Click in, change a sentence, fix a word, personalize anything.

**💬 Natural Language Refinement**
A chat input lives at the bottom of every preview. Type instructions like *"make this simpler"* or *"add more analogies"* and the document updates in real time.

**🔄 Per-Card Regeneration**
Hit ↻ on any card to regenerate just that one document without touching the rest.

**📥 Flexible Downloads**
- Download any document as a formatted PDF
- Download everything as a ZIP organized into `Student_Materials/` and `Teacher_Answer_Keys/`
- Hit Print All for a clean print-ready view of all 9 student documents

---

## How It Works

LessonLift uses the **Anthropic API** (`claude-sonnet-4-20250514`) across four sequential generation calls:

Upload / Topic Input
↓
Call 1: Extract metadata + generate 3 lesson summaries
↓
Review Step (teacher edits topic, grade, key concepts)
↓
Calls 2–4: Generate worksheets, practice sets, answer keys
↓
Results: 12 documents, fully interactive

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS + CSS variables |
| Fonts | Fredoka One, Nunito, Caveat |
| AI | Anthropic API — claude-sonnet-4-20250514 |
| File Parsing | pdf-parse, mammoth |
| PDF Generation | jsPDF |
| ZIP Downloads | JSZip + file-saver |

---

## Getting Started
```bash
git clone https://github.com/arushis1212/lesson-lift.git
cd lesson-lift
npm install
cp .env.example .env.local
# Add your Anthropic API key to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and upload a lesson plan.

---

## The Vision

The achievement gap isn't a student problem — it's a time problem. LessonLift gives every teacher the superpower of differentiated instruction without the impossible time cost that comes with it.

**No teacher left burned out. No student left behind.**

---

*Built at a hackathon using the Anthropic API.*
