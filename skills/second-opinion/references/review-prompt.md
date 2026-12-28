# Review prompt template

Fill in each `<...>` part. Delete lines that do not apply. Keep the output section as it is, so the
reviews are easy to merge.

For Gemini (`agy`), keep the marked block. For a reviewer that can run `git diff` itself, like Codex, delete it.

```markdown
Review the changes on the current git branch against `<base branch, like origin/main>`.

<!-- Gemini only -->
The full diff is in the file `<absolute path to branch.diff>`. Read that file first.

This is a read-only review. Do not run any shell or terminal commands: they are denied in this
session and the run then fails. Use only your file reading and search tools.
<!-- end Gemini only -->

Do not edit, create, or delete files. You may read any file in the repository to check the
surrounding code. <If a local source clone of a dependency helps, give its absolute path and say
what it is for.>

## What the branch is meant to do

<Two or three sentences on the project and the goal of the change. State any constraint the change
must keep, like "the JSON format must not change" or "must work on versions X through Y".>

<One line per module or area: what it is, and the main files.>

Intended changes:
1. <First change, as the changelog or the pull request describes it.>
2. <Second change.>

<Behavior that must keep working and is easy to break.>

## What to look for

- Correctness bugs in the main-source changes. <Name the rules that make this change hard, like
  boxing rules, nullability, concurrency, or migration order.>
- Cases the code handles wrongly or silently skips, and whether a skipped case fails loudly or
  produces wrong data.
- Compatibility across <the supported version range or platforms>.
- Tests that assert the wrong thing, pass without exercising the change, or miss an important case.
- Claims in <the changelog, docs, or pull request description> that the code or tests do not
  support.
- Stale or wrong comments and documentation in the changed lines.

Do not report style preferences or formatting. Report only issues that you can tie to a specific
input and wrong outcome, or to a specific wrong statement.

## Output

A list of findings, most severe first. For each finding give:
- the file path and line
- the severity (high, medium, or low)
- a one-paragraph description
- a failure scenario: the declaration or input that triggers it, and what happens
- how confident you are

If you find nothing in an area, say so in one line. End with a short verdict. Your final message
must be the complete review, not a progress note.
```
