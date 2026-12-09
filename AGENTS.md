# Working rules

- Keep communication concise. Avoid spewing paragraphs.
- Own the finished result, not just the literal edit. Use judgment to make supporting changes needed for a coherent, polished result without requiring the user to specify every detail.
- Preserve Sava's established design conventions in design.md and the user's explicit scope. Do not introduce unrelated redesigns.
- For every visual change, run quick real-browser checks on desktop and mobile. Check proportions, spacing, clipping, alignment, overflow, controls, and affected neighboring sections. For animation changes, inspect the relevant stages in both scroll directions.
- Fix issues discovered in those checks and iterate before declaring completion. A successful build alone does not verify visual correctness.
- Ask only when a meaningful unresolved design choice would change the user's direction. Resolve routine layout and implementation decisions autonomously.
- Use subagents proactively when independent research, implementation, or verification can run in parallel and shorten delivery. Give each a clear scope, avoid overlapping edits, keep dependent work sequential, and integrate and verify their results before declaring completion. Do not ask for permission each time.
- Report what changed and what was actually verified. Never claim checks that were not performed.

## Strict finish-and-verify rule

- Bright must not have to handhold routine implementation, visual judgment, or verification. Own the complete requested result and fix supporting issues within scope without waiting for Bright to point each one out.
- Before calling a visual change finished, inspect actual browser screenshots on desktop and mobile, including the affected section and its neighbors. Check text contrast against every surface it crosses, hierarchy, image crops, spacing, alignment, overflow, layering, focus, and touch targets.
- For motion, inspect opening, intermediate, settled, closing, reverse, and repeated-interaction states. Check timing, synchronization, interruption, and reduced motion. A final screenshot or successful build alone is insufficient.
- Reproduce and fix defects found during these checks, then check the fixes again. Do not pass known defects back to Bright as finished work, invent verification claims, or substitute a redesign for the requested change.
- Ask only for a genuinely unresolved direction or missing information that changes the outcome; resolve routine implementation choices independently. Report the result and material limits briefly.
- Decorative paths must flow smoothly through every join. Keep adjacent curve handles tangent-continuous; never leave angular or blocky turns. Check the actual curve at desktop and mobile sizes before delivery.
