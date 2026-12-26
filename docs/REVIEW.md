# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the spec and the change's plan.md:** the change does what `docs/spec.md`, the area files in `docs/specs/` that it touches and `docs/changes/<branch name>/plan.md` say, with nothing missing and nothing extra. Use the index in `docs/spec.md` to find the area files, including any the change affects but didn't update.
- **Follows STANDARDS.md:** the change follows the coding standards in `docs/STANDARDS.md`.
- **Described by the spec:** flag any code whose behavior neither `docs/spec.md` nor an area file in `docs/specs/` describes, and any area file or summary the change leaves out of date.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.