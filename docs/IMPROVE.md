# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Find them in the review's report, the branch's fix commits (`git log main..HEAD`), what each phase found according to `plan.md` and the change's `docs/STATUS.md` entry, and ask the person what they corrected. A small change may have no `docs/changes/` folder or `plan.md`; then use the commits and the `docs/STATUS.md` entry.
2. Look for an earlier time each mistake happened, in the "Seen once" notes in `docs/STATUS.md` and in its older entries, some of which describe mistakes without that heading. The same cause in a different place is a repeat.
3. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead, and if a check already exists, see why it missed this one.
4. Add each mistake seen only once to the change's `docs/STATUS.md` entry, under "Seen once", so the next round can spot a repeat.
5. Remove anything out of date. Compare `AGENTS.md` with what the scripts, hooks and CI really do.
6. Improve this file, so that the next round makes a better change. Keep this as the last step.
