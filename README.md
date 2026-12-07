# Study Quest

**Your textbook, turned into a game.** Snap your book pages and Claude turns any chapter into interactive lessons and challenges.

A study game that turns textbook chapters into short interactive lessons followed by challenges. You help Mira, the curator of the *Museum of Everything*, win one exhibit per mission. Each subject is a museum wing and each chapter is a room.

It runs as a [Claude artifact](https://claude.ai): Claude reads uploaded book pages, builds the lessons and questions, and grades open answers.

## Free example and first-time tour

- **Free example:** the Science wing comes with a ready-made chapter, *Our Solar System*: three missions and a final test. It was written for Study Quest from common scientific knowledge, with no textbook material, and is released under the same MIT License as the code. It lives in `example.js`, in the same format as the chapters Claude builds.
- **First-time tour:** on the first visit Mira gives an 8-step guided tour. It points at the free example, shows how to create a subject, walks through the upload screen with tips for good photos, and explains the daily review. It runs once; **Show the tour again** in Settings replays it.

## How a chapter plays

1. **Lesson first.** One idea per card, each with a picture, read aloud by Mira. Between cards come small interactive checks:
   - guess a number before it's revealed
   - tap words into a sentence
   - tap every item that fits
   - put a chain in order
   - worked examples revealed step by step
   - map tours
2. **Challenge.** No multiple choice. You answer in writing or out loud:
   - recall, numbers, lists and fill-in-the-gaps
   - sorting, ordering and matching
   - map clicks
   - open "Explain" questions, which Claude grades against the key points a teacher looks for
3. **Rewards.** 1–3 stars, a museum exhibit, XP, combos and ranks. Missed questions come back a few questions later.
4. **Daily expedition.** Spaced repetition (Leitner boxes) brings facts back just before you'd forget them, mixed across all subjects.

## Adding subjects and chapters

In the game, choose **New subject** or **Add a chapter from book pages**, then upload photos, scans or a PDF of one section of the book. PDF pages are turned into images in the browser with PDF.js; for a PDF with more than 12 pages you choose the page range (at most 30). `builder.js` builds the chapter in three stages:

1. **Read:** Claude turns the page images into a faithful study text, in batches.
2. **Plan:** Claude splits that text into 2–5 missions plus a final test.
3. **Build:** for each mission, Claude writes the lesson steps and challenge questions, choosing the building blocks that suit the subject. Maths gets worked examples and number answers; history gets timelines and cause → consequence chains; geography gets maps; languages get vocabulary matching.

Every step and question Claude returns is checked and cleaned before the game uses it (`sanitize`/`clean*` functions in `builder.js`). Unknown types, broken items and country names the map doesn't know are dropped.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | The app: library, subject wings, journey map, lesson and challenge engine, feedback, progress |
| `builder.js` | Prompts and the page-to-chapter pipeline, plus validation of generated content |
| `visuals.js` | Mira, exhibit drawings and the generic visual blocks used on lesson cards |
| `example.js` | The free example chapter, *Our Solar System* |
| `geo.js` | Bundled map libraries: d3-array, d3-geo, topojson-client |
| `pdf.min.js`, `pdf.worker.min.js` | Bundled [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174, loaded only when a PDF is uploaded |
| `countries-110m.json` | World country shapes for the map questions |

## Platform features used

The page uses the Claude artifact runtime (`window.claude.use(...)`). Each feature is optional, and the game falls back gracefully when it's missing:

- `sample` (with images): builds chapters and grades answers. Without it, open answers are self-checked against key points.
- `db` + `user`: a shared library of subjects and chapters, and private progress per person. Without them, both are kept in `localStorage`.
- `tts`: read-aloud. Without it, the browser's speech synthesis is used.
- `dictation`: spoken answers. Without it, answers are typed.

## Licence

The code is released under the [MIT License](LICENSE).

Bundled third-party files keep their own licences: the map libraries in `geo.js` (d3-array, d3-geo and topojson-client, all ISC), PDF.js (Apache License 2.0) and the world map data (world-atlas, ISC, built from public-domain Natural Earth data). Their licence texts are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Book pages you upload, and chapters generated from them, remain subject to the textbook publisher's copyright. Use them for your own study and don't publish them.
