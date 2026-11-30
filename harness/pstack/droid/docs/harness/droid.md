# pstack in Factory Droid

pstack skills use Cursor names. In Droid, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Droid |
| --- | --- |
| `Task` | `Task`. The parent owns every fan-out: a custom droid cannot spawn another `Task`, so a child returns its worker plan and questions to the parent. |
| `AskQuestion` | `AskUser`, in the interactive parent only. A child reports the question instead of asking. |
| Open a todolist, or copy steps into the todolist tool | `TodoWrite`, keeping the original gates and explicit skips. |
| Run another pstack skill (`/name` or "the **name** skill") | `Read` `<pstack>/skills/<name>/SKILL.md` and follow it. When you tell the user to type it, write `/<name>`. |
| A shell step | `Execute`. The working directory and environment do not persist between calls, so put setup and use in one command. |

## Subagent fields

| Cursor | Droid |
| --- | --- |
| `subagent_type: generalPurpose`, writer | `worker`, or the named droid the role resolves to. |
| `subagent_type: generalPurpose`, `readonly: true` | `explorer`. Never a writer with a prose-only restriction. |
| `poteto-agent`, `comment-sicko` | The plugin's own droids of those names. Both are `model: inherit`. |
| The `model:` line in a droid's file | No per-call model exists. A role resolves to `inherit-parent` or `droid:<name>`, never a slug. |
| `readonly: true` | Drop the field. Spawn `explorer` or a read-only personal droid instead. |
| `environment: "cloud"` | Drop the field and give the worker its own worktree at the named branch or commit. A worktree is not a cloud VM. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Tell the worker to check out `<b>` first. |
| `run_in_background: true` | `await: false`, already the default. Completion arrives on its own; never poll for it. |
| `resume` | The earlier `Task` id, only where the fresh-subagent rule allows it. |
| `file_attachments` | Absolute paths in the brief, and `image_paths` when the parent can attach images. |

## Models

| Cursor | Droid |
| --- | --- |
| A `claude-*`, `grok-*`, or `gpt-*` model slug, and its effort suffix | No meaning here. Resolve the role instead and never pass a slug. |
| `auto` or `inherit-parent` | The parent session's model and effort. Spawn `poteto-agent` for writers and `explorer` for read-only work, and pass no `complexity`, so Subagents routing leaves the parent model alone. |
| A role value naming a model | `droid:<name>` for a personal droid in `~/.factory/droids/` that pins its own model and effort. `complexity` cannot raise it. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `~/.factory/pstack-models.md`, one line per role. With no file, or no line for the role, use the skill's own default, which is `inherit-parent`. A panel list launches one droid per entry, and an `inherit-parent` entry never cross-judges. |

Effort is never per-role here. An inherited role takes the parent session's model and reasoning effort, whatever the session selector shows, up to `max`. A pinned droid takes the effort in its own file, and Droid ignores `reasoningEffort` on a droid whose model is `inherit`. So no role needs an effort value, and a skill's budget arithmetic changes nothing on Droid.

## Roles

The role map has exactly these roles, and each pstack skill reads its own:

```
feature, refactoring: inherit-parent
bug-fix: inherit-parent
perf-issue: inherit-parent
hillclimb: inherit-parent
judgment and prose: inherit-parent
arena runners: inherit-parent, inherit-parent, inherit-parent
arena cross-judge pool: inherit-parent, inherit-parent
swarm workers: inherit-parent
interrogate reviewers: inherit-parent, inherit-parent, inherit-parent
```

A line for any other role came from a retired setup. Drop it when you rewrite the file and say which lines you dropped.

## setup-pstack

Droid needs no per-role model and no per-role effort: an inherited role runs the parent session's model and effort, and Droid's own Subagents settings already default to `inherit`. This file exists for one reason only: upstream's skill defaults name Cursor slugs, and `inherit-parent` replaces them. When every role already reads `inherit-parent`, say so and stop; there is nothing to configure.

Follow the skill's steps with these changes:

- Detect. Nothing to detect. The targets are the droids this session can spawn plus the personal droids in `~/.factory/droids/`; a role needs a model only if the user asks to pin one.
- Defaults. All nine roles are `inherit-parent`, which already covers code, prose, panels, workers, and reviewers. Keep the `# defaults: 3` line so a newer pstack does not read the file as an old setup.
- Budget. Skip the question. An inherited role has no effort of its own, and Droid ignores `reasoningEffort` on a droid whose model is `inherit`. Record `# budget: inherited (parent session)`.
- Write. Write `~/.factory/pstack-models.md` with no frontmatter, the comment lines, that budget line, and one line per role. Overwrite the whole file so re-runs stay idempotent. Never put the role lines in `AGENTS.md`.

Only when the user asks to pin a role: create a personal droid in `~/.factory/droids/` with `model:` and, if wanted, the effort that model's row in Droid's model list allows, then write `droid:<name>` for that role.

## Paths

| Cursor | Droid |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.factory/skills/`, `~/.factory/skills/`. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `~/.factory/plugins/cache/`, `.factory-plugin/plugin.json`. Use the plugin root the parent names, not an arbitrary cache copy. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md` or native settings. Droid never reads `.mdc` files; the model file above is the one exception. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. The plugin ships the skills, `docs/guide/`, and `README.md`. Read the local copy and never fetch it. Give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | The current session's record under `~/.factory/sessions/`. Read only this workspace's session, never unrelated chats. |

## Cursor-only features

Droid has no Cursor Automations, Bugbot, Cursor cloud agents, or built-in PR tool. When a step needs one, put one line in your reply, `Skipped in Droid: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | Droid |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a PR are ordinary review threads, so triage them with the forge command the step gives. Skip a step that starts, waits for, or configures Bugbot. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| A built-in PR tool | Use the forge command the step gives, such as `gh pr create`. That is not a skip, so write no line. |
