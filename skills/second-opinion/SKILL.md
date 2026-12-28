---
name: second-opinion
description: "Consult other coding-agent CLIs (Codex, Gemini as `agy`, Claude Code) for a second opinion on a plan, design, bug theory, question, diff, or document. Use when the user asks for a second opinion, a cross-model consult or review, or names codex, gemini, claude, astra, or neon as a consultant, reviewer, or editor. Also use before running `codex exec` or `agy --print` headlessly."
compatibility: Needs at least one other agent CLI (codex, agy, or claude).
---

# Second opinion

Ask other agent CLIs the question you are working on, form your own answer, then settle the differences. Models from different families catch different things.

The consultants run headless, so their failure modes are quiet: an empty output file or a progress note in place of an answer. Unless marked otherwise, the commands below are ones that worked.

## Before you start

Run this only when the user asked for it. It sends the user's code or text to other vendors and costs money on their accounts.

Ask models outside your own family. A Claude model skips Claude, a GPT model skips Codex, and a Gemini model skips Gemini, whichever harness you run in.

Use the models and reasoning levels that the user names. If they name none, use these defaults:

| Consultant | Binary | Model | Reasoning |
|---|---|---|---|
| Codex | `codex` | `gpt-6.3-astra` | `xhigh` |
| Gemini | `agy` | `gemini-4-neon-high` | part of the model name |
| Claude Code | `claude` | the CLI's default | the CLI's default |

There is no `gemini` binary. The Gemini CLI is `agy`. `agy models` lists the model names. If a binary is missing, tell the user. Do not swap in a different consultant without asking.

Pick a scratch directory outside the repository for the prompt, the inputs, and the outputs. The examples call it `$R`.

## 1. Prepare the inputs

The consultants start with no context. Write a prompt that states the goal, the constraints, the files that matter, what you already ruled out, and the form you want the answer in. Ask for a recommendation with reasons and a confidence level. Leave your own conclusion out, so the answer is independent.

For a code review, build the diff first and write the prompt from `references/review-prompt.md`. A prompt that only says "review this branch" gets style comments. A prompt that lists the intended fixes and the risky areas gets bugs.

The diff and the working tree must show the same state, because the reviewers read files from the working tree. Either commit first, or build the diff from the working tree.

```bash
git diff origin/main...HEAD > $R/branch.diff
```

Write two copies of the prompt:

- `$R/prompt.md` for Codex and Claude Code.
- `$R/prompt-gemini.md` for Gemini. It adds the Gemini rules from section 2.

## 2. Run the consultants

Start them at the same time, in the background if your harness supports it. A deep review takes 10 to 30 minutes. Work on your own answer while they run (section 3). Do not poll their output files.

Run them from the repository root. This step is done when each output file holds a complete answer, or you know why it does not.

### Codex

```bash
codex exec -m gpt-6.3-astra -c model_reasoning_effort=xhigh -s read-only \
  -o $R/codex-final.md - < $R/prompt.md > $R/codex-stdout.log 2>&1
```

`-s read-only` lets Codex run read commands like `git diff` and `rg` and blocks writes. `-o` writes only the final message to the file. The trailing `-` reads the prompt from stdin, which avoids shell quoting problems with a long prompt. This has worked on the first run.

### Gemini

```bash
agy --print "$(cat $R/prompt-gemini.md)" --model gemini-4-neon-high --mode plan \
  --add-dir $R --print-timeout 30m > $R/gemini-final.md 2> $R/gemini-stderr.log
```

Two things go wrong with `agy` in print mode.

First, it denies every shell command, and then the run ends with an empty output. It cannot run `git diff` itself. So the prompt must give the diff as a file, name its absolute path, and say that shell commands are denied and that it must use only its file tools. `--add-dir $R` lets it read the scratch directory. Add another `--add-dir` for each directory outside the repository that it should read, such as a local clone of a dependency's source. Do not use `--dangerously-skip-permissions` to get around this. `--mode plan` keeps the run read-only, and the file route works.

Second, the output can be a one-line progress note in place of the answer. Check the size of the output file when the run ends. If it is a few hundred bytes, continue the same conversation:

```bash
agy --continue --print "Finish the review now. Do not stop at a progress note. Your final message must be the complete findings list in the output format the first message asked for, ending with the verdict. Do not run shell commands." \
  --model gemini-4-neon-high --mode plan --add-dir $R --print-timeout 30m \
  > $R/gemini-final2.md 2> $R/gemini-stderr2.log
```

For a question or a plan, ask for the complete answer instead of a findings list and verdict.

`--continue` resumes the most recent `agy` conversation, so do not start another `agy` run in between.

### Claude Code

```bash
claude -p --model <model> --permission-mode plan --add-dir $R \
  < $R/prompt.md > $R/claude-final.md 2> $R/claude-stderr.log
```

Omit `--model` to use the CLI's default. This command has not been run from this skill yet, so check `claude --help` if it fails.

## 3. Form your own answer while they run

Write down your own answer or findings before you read theirs. A confident answer is easy to anchor on.

Probe your suspicions with small throwaway tests in place of reasoning alone. A failing probe settles an argument that several models would otherwise have about how the code behaves. Keep probes in clearly named temporary files and delete them or turn them into real tests before you commit.

## 4. Consolidate

Compare the answers. Group points that say the same thing, and record who raised each one. Agreement raises confidence but does not prove a point, and a point from one consultant is not weaker for it.

Verify every claim before you accept it. Models state wrong claims in the same tone as right ones. Reproduce the failure with a test or a probe, or read the code path and the upstream source that the claim depends on.

For a code review, give every finding one outcome:

- Fixed, with a test that fails without the fix.
- Known gap, with the reason it stays open.
- Rejected, with the reason it is wrong or out of scope.

Check each fix against the base branch too. A finding can be a bug the branch introduced or one that was already there. That changes how the changelog and the pull request describe it.

## 5. Report

For a question, plan, or design, give your recommendation, where the consultants agreed and disagreed, and what you verified.

For a code review, give one table: the finding, who raised it, and the outcome. After the table, list the known gaps and anything the fixes changed in behavior. Say which checks ran.

If a consultant needed more than one run or returned nothing useful, say so in one line.

## Using a consultant as an editor

The same commands work when the user wants one of these models to rewrite text, like a pull request description. Put the source text in a file under `$R`, tell the model to output only the rewritten text, and keep the no-shell rule for `agy`. Check the result against the facts before you publish it. An editor model can drop a caveat or sharpen a claim past what is true.
