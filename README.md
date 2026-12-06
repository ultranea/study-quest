# Study Quest

**Your textbook, turned into a game.** Snap your book pages and Claude turns any chapter into interactive lessons and challenges.

A study game that turns textbook chapters into short interactive lessons followed by challenges. You help Mira, the curator of the *Museum of Everything*, win one exhibit per mission. Each subject is a museum wing and each chapter is a room.

It runs as a [Claude artifact](https://claude.ai): Claude reads uploaded book pages, builds the lessons and questions, and grades open answers.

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

In the game, choose **New subject** or **Add a chapter from book pages**, then upload photos or scans of one section of the book. `builder.js` builds the chapter in three stages:

1. **Read:** Claude turns the page images into a faithful study text, in batches.
2. **Plan:** Claude splits that text into 2–5 missions plus a final test.
3. **Build:** for each mission, Claude writes the lesson steps and challenge questions, choosing the building blocks that suit the subject. Maths gets worked examples and number answers; history gets timelines and cause → consequence chains; geography gets maps; languages get vocabulary matching.

Every step and question Claude returns is checked and cleaned before the game uses it (`sanitize`/`clean*` functions in `builder.js`). Unknown types, broken items and country names the map doesn't know are dropped.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | The app: library, subject wings, journey map, lesson and challenge engine, feedback, progress |
| `builder.js` | Prompts and the page-to-chapter pipeline, plus validation of generated content |
| `visuals.js` | Mira, exhibit drawings, the built-in lesson pictures and the generic visual blocks |
| `geo.js` | Bundled map libraries: d3-array, d3-geo, topojson-client |
| `countries-110m.json` | World country shapes for the map questions |

## Platform features used

The page uses the Claude artifact runtime (`window.claude.use(...)`). Each feature is optional, and the game falls back gracefully when it's missing:

- `sample` (with images): builds chapters and grades answers. Without it, open answers are self-checked against key points.
- `db` + `user`: a shared library of subjects and chapters, and private progress per person. Without them, both are kept in `localStorage`.
- `tts`: read-aloud. Without it, the browser's speech synthesis is used.
- `dictation`: spoken answers. Without it, answers are typed.

## Optional built-in chapter

You can add a ready-made chapter that is always available by creating `questions.js` and loading it in `index.html` right after `visuals.js` (`<script src="questions.js"></script>`). It defines the chapter (`window.LESSON`, `window.LEARN` and `window.AFRICA`); see `builtinChapter()` in `index.html` for the format. This repository ships without one, so the museum starts empty. That file is listed in `.gitignore` because a chapter written from a textbook can contain copyrighted material.

## Licence

The code is released under the [MIT License](LICENSE).

Bundled third-party files keep their own licences: the map libraries in `geo.js` (d3-array, d3-geo and topojson-client, all ISC) and the world map data (world-atlas, ISC, built from public-domain Natural Earth data). Their licence texts are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Book pages you upload, and chapters generated from them, remain subject to the textbook publisher's copyright. Use them for your own study and don't publish them.
