Review the uncommitted frontend changes in /workspace/first-users-directory (git diff; stage 2 of audit fixes). Review only: do NOT edit files, commit, deploy or push.

Stage 1 handoff: .prompts/audit-stage2-handoff.md. Stage 2 brief: .prompts/44-audit-frontend-codex.md. Audit report: /workspace/firstatlas-audit/report.md.

Check:
- Fold captions use getFoldLabel with dynamic counts in desktop AND mobile SVG; labels fit without clipping at 1440 and 390 (build and inspect rendered HTML or screenshots if useful).
- Detail breadcrumb uses getFoldLabel and locale separator (en "/"); zoom section label updated.
- EN home features reddit-macapps (hero secondary CTA, map highlight, zoom section); zh still PTT iOS.
- Primary hero CTA links to #dir with new copy and scrolls meaningfully on desktop.
- DirectoryClient shows only available facet values; advanced badge uses countAdvancedFilters; URL-selected unavailable values still behave sensibly.
- Language links write fa_locale cookie in header, drawer and footer; no hydration issues.
- EN h1 has a space between lines in DOM text.
- No regressions to Plan B design, accessibility, search params.
Run typecheck/lint/unit tests/build as needed. E2E failures from outdated expectations are expected (stage 3).
Output findings with severity, file:line, fix, then verdict.