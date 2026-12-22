# TON-10 part A review

Reviewed the local diff against `.prompts/25-redesign-i18n-claude.md`. No blocking findings remain.

| Severity | File | Issue | Fixed? |
| --- | --- | --- | --- |
| Medium | `src/lib/i18n.ts` | Both footers claimed someone reads every channel’s rules and recent posts. The data guide permits manual and automated checks and does not require reading recent posts. | Yes, both locales now describe the supported methods, recorded date and detail-page warning. |
| Low | `tests/unit/i18n.test.ts` | Footer substring checks would accept the unsupported claim or a reversed cutoff. | Yes, both complete notes are checked against independent literals. |
| Low | `src/lib/i18n.ts`, `tests/unit/i18n.test.ts` | The English result summary produced “0 of 1 channels.” | Yes, pluralization follows the total. Tests cover 0 of 1 and 1 of 38. |

## Review evidence

- Both locales match the required trust pill, metrics template, four chips, filter labels, case-study badge, visit CTA, checklist button and copied state, source button, newsletter headline and footer heading exactly. No Simplified Chinese characters found in the additions. The Taiwan wording is idiomatic apart from deliberately compressed marketing copy. The mandated English metrics template still yields “1 verified channels” at a total of one. Preserved it for exact compliance.
- Both literals implement `Dictionary` under strict TypeScript. The recursive shape test compares all nested keys and leaf kinds. Section checks repeat that coverage. Literal expectations and varied numeric inputs exercise the actual dictionary functions. Existing keys and signatures remain intact. Only the existing subtitle and search placeholder changed in each locale. The placeholder matches `DirectoryClient.tsx`.
- `data/README.md` lines 62, 158 and 192 describe verification methods and date updates. `scripts/import-channels.ts` imports the research date. The channel detail page passes `lastVerifiedAt` to `src/components/FreshnessBadge.tsx`. After mount, exactly 90 elapsed days still counts as fresh. The amber badge appears only above 90 days. The unit tests check copy. The timing comparison was reviewed in source.

## Local verification

All passed. `npm run validate:data` validated 27 files with 27 unique slugs. `npm run typecheck` and `npm run lint` reported no errors. `npm test` passed 254 tests across six files. `git diff --check` passed.
