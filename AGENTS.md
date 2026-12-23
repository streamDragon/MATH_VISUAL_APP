# AGENTS

- **Current product (23 Dec 2026): `public/learn.html` + `public/vz/`. Read `README.md` first.** The older notes below about home, drawer, playtime clock and photo intake describe retired code; the teaching principles still apply.

- **Single maintained product on main (7 Dec 2026).** Improve or replace the existing implementation in place. Do not create competing versions, duplicate homes, or permanent legacy copies. Git history is the rollback mechanism. Before retiring a route, migrate usable content, deep links and learner progress and verify equivalent behavior.
- **Teaching revision:** Meaning is at the centre of picture, words and algebra. Begin with a purpose or mathematical question; show exactly what to touch; distinguish what follows, what depends on more information and what cannot follow; end with transfer and limits. Separate conceptual understanding from calculation; give local sign feedback. Update the agreed specification in place.

- **Read first: [the agreed spec](docs/teaching/AGREED_SPEC_2026-11-13.md), agreed with Haggai on 13 Nov 2026. It overrides older docs where they conflict.** Before adding any new module, do the consolidation in [the phone review](docs/teaching/PHONE_REVIEW_2026-11-13.md): one home with one next step, one navigation, one theme. Activity 2's map is detailed in [the general–particular map](docs/teaching/GENERAL_PARTICULAR_MAP.md).
- Background (older, still useful for context): start with [the current teaching handoff](docs/APP_AUDIT_AND_TEACHING_HANDOFF_2026-11-12.md) and [the implemented meaning-weave delta](docs/VIZY_MEANING_IMPLEMENTATION_2026-11-12.md). Prioritize an individual mobile learner and photo submissions to Haggai's human editorial inbox; classes/groups are later. Teach meaning, representations and justified next actions; do not add a mandatory full-solution flow. An optional student notebook is acceptable.
- For the optional Story Corner overlay, read [its design, sources and editorial safeguards](docs/VIZY_STORY_CORNER_2026-11-13.md). Do not attribute the kettle joke to Robert Aumann as a documented quote.
- The first consolidation pass is recorded in [docs/teaching/CONSOLIDATION_IMPLEMENTATION_2026-11-13.md](docs/teaching/CONSOLIDATION_IMPLEMENTATION_2026-11-13.md); next work follows the agreed new activity engine, not new standalone homes.
- For every UI/frontend task, use Playwright before and after code changes.
- Validate mobile layout on iPhone 13.
- Do not stop after editing code; verify in browser.
- Check horizontal overflow, readable text, visible CTA, and first-screen usability.
