# Review test changes for FirstAtlas rebrand + UI polish (READ-ONLY: do not modify files, do not commit)

Repo: /workspace/first-users-directory. Review uncommitted changes in tests/ (`git diff -- tests`) written by Claude Code. Log: .prompts/16-tests-claude.log.

The tests should assert:
1. FirstAtlas branding in titles, header, footer, JSON-LD, /llms.txt; absence of old brand names.
2. "Clear all filters" button hidden on initial load, shown when a filter or search is active (incl. direct filtered URL), hidden again after reset.
3. Card summary rendered fully without "[..." truncation (PTT EZsoft EN), not visually clipped.

Look for: weak/tautological assertions (tests that would pass even if the behavior regressed), flakiness (timing, hydration, debounce on search), locale coverage gaps, reliance on implementation details, tests that pass for the wrong reason (e.g. checking a button that is hidden via CSS vs not rendered; checking clipping incorrectly). You may run the suite. Output numbered findings with severity and concrete fixes; say explicitly if none.
