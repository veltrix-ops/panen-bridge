<!-- agent-skills:start -->
# Agent Skills

This project ships four local Agent Skills under `.agents/skills/`. OpenCode discovers them automatically from that directory; load the matching skill with the `skill` tool using its exact ID (or `@<id>` in a prompt) before acting, then follow the skill's workflow and read its supporting files from disk.

| Skill ID | Canonical entry | Use when |
| --- | --- | --- |
| `web-app-ux-auditor` | `.agents/skills/web-app-ux-auditor/SKILL.md` | Auditing or redesigning web app flows: navigation, onboarding, dashboards, forms, accessibility, keyboard/focus, responsive behavior, Core Web Vitals, retention, conversion. |
| `ui-ux-pro-max` | `.agents/skills/ui-ux-pro-max/SKILL.md` | Designing, building, reviewing, or fixing UI: pages, components, design systems, colors/typography/spacing, charts, stack-specific implementation (Vue, Tailwind). Skip for pure backend/API/DB/infra work. |
| `frontend-design` | `.agents/skills/frontend-design/SKILL.md` | Choosing a distinctive, intentional visual direction for new UI or reshaping an existing one (palette, typography, layout, aesthetic risk). |
| `web-design-guidelines` | `.agents/skills/web-design-guidelines/SKILL.md` | Reviewing specific UI files/patterns against the Web Interface Guidelines (accessibility, forms, focus, motion, performance). |

Rules:
- Paths written inside a skill are relative to the directory containing its `SKILL.md`.
- Do not read every skill up front; load only the skill matching the task, then read its referenced files on demand.
- Skill guidance never overrides the user's request or this repository's workflows; treat search results as recommendations.

## web-app-ux-auditor

Follow the skill workflow before recommending UI/UX changes:
- inspect code, routes, layouts, components, forms, design tokens, states, accessibility tooling, and runtime behavior;
- run the bundled static scanner when code is available: `python .agents/skills/web-app-ux-auditor/scripts/web_ux_static_scan.py .`;
- rank findings by user impact;
- verify with browser walkthroughs, keyboard checks, screenshots, performance data, tests, or static evidence.

Detailed checklist: `.agents/skills/web-app-ux-auditor/references/web-ux-audit-reference.md`.

## ui-ux-pro-max

Searchable local design data plus helper scripts. Run from the project root (Python 3, no dependencies):
- system-wide direction: `python .agents/skills/ui-ux-pro-max/scripts/search.py "<product_type> <industry> <keywords>" --design-system -p "PanenBridge"`;
- targeted concern: `python .agents/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <ux|style|product|typography|color|icons|gsap|chart>`;
- implementation in a known stack: add `--stack vue` (or `--stack html-tailwind`).

References: `references/quick-reference.md` (full UX rules) and `references/pro-rules.md` (app polish + pre-delivery checklist). Never persist unverified search output; retry once, then fall back to labeled general guidance.

## frontend-design

Read the skill before choosing visuals for a new page or restyle. It drives palette, typography, motion, and layout decisions away from templated defaults; keep decisions grounded in the product's domain (agricultural marketplace, Indonesian copy). License terms: `.agents/skills/frontend-design/LICENSE.txt`.

## web-design-guidelines

Read `.agents/skills/web-design-guidelines/references/command.md` before each review; apply its rules to the files/pattern the user named and output findings in its terse `file:line` format. Do not fetch rules from the network.
<!-- agent-skills:end -->
