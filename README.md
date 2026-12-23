# ויזי (Vizy): seeing mathematics before solving it

A Hebrew, phone-first app for grade 9 and grade 11 (4 units). It builds representations: words, picture, algebra. It does not solve exercises and does not replace the book.

Live: https://math-visual-app-pi.vercel.app/ (Vercel deploys every push to `main`).

## Where things are

| Path | What |
| --- | --- |
| `public/learn.html`, `public/vz/` | The app. `grade9.js` and `grade11.js` hold all 39 lessons as data; `stage.js` draws every picture; `lesson.js` plays a lesson; `app.js` is home, book questions, class, teacher, settings |
| `public/vz/tools.js` | Phrases found in textbook questions and the lessons that help with each |
| `public/vz/photos/` | CC0 photographs from Wikimedia Commons; the traced maths is in `photos.js` |
| `api/vizy.js` | Questions to Haggai, the book bank, class mode. Setup: `docs/SERVER_SETUP.md` |
| `public/problem-map.html` | Deeper inquiries, opened from the end of related lessons |
| `index.html?workspace=1` | The original graph lab, web only. Not linked from the app: its opening screen confused people |
| `android/`, `scripts/pack-app.mjs` | Android app. Only files the app uses are packed (`dist-app/`) |
| `store/` | Google Play texts, form answers and images |

Curriculum scope: the Ministry of Education's 2026/27 grade 9 teaching sequence and 4-unit grade 11 recommendations (questionnaire 35471).

## Commands

```bash
npm ci
npm run dev            # http://localhost:5173/learn.html, with a local in-memory server
npm test               # logic and API
npm run test:e2e       # browser journeys, including every step of every lesson
npm run build
npm run cap:sync       # web build + Android assets
```

Release: `npm run cap:sync`, then `gradlew bundleRelease` in `android/` with JDK 21. Signing reads `android/keystore.properties` (never committed). Raise `versionCode` in `android/app/build.gradle` for each upload.

## Adding a lesson

Copy a lesson in `grade9.js` or `grade11.js`. A step is `pick`, `do`, `words`, `match`, `verdict` or `tap`. Wrong-answer feedback asks or points; it never states the answer. Run `npx playwright test tests/vizy-lessons.spec.ts`: it checks that every goal can be reached, every formula renders and every step fits a 360 by 640 screen.

In a lesson, `after` is the picture that appears once the answer is right and `why` is what Vizy says about it. A step without a picture in the question should have both.
