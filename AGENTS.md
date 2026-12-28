# DevLab agent instructions

**English** · [Русский](AGENTS.ru.md) · [Українська](AGENTS.uk.md)

Read the [overview](README.md) and [guide](docs/guide.md). Check the current main, open PRs and working tree. Continue an existing PR on its branch or branch from current main. Preserve others’ changes. Use English for code, commits and PRs. Do not merge or force-push without permission.

## Boundaries

- Keep this repository independent. Never import firmware, vendor SDKs, private logs, identifiers, credentials, screenshots of personal data or another project’s Git history.
- The host binds to loopback. Maintain host and origin checks, bounded imports, sandboxed frames, source and session checks and timer cleanup. Treat extension contents as untrusted input. Never run package installers, shell scripts or Lua. No vehicle writes or calls to a live vehicle.
- Keep the no-dependency startup and the example functional. Document each simulated contract and unsupported operation. Do not infer real-world compatibility from the manifest, a mock or a passing browser check.

## Before submitting

1. Run `node --test`, `git diff --check` and `git diff --cached --check`. Add regression tests for each fix.
2. Run `node server.js`. Follow the guide with Signal Scope and a second trusted fixture. Check all three languages, keyboard, buttons, empty data, timeout, recovery, pause/resume, restart and app replacement.
3. Update README, AGENTS and guide in English, Russian and Ukrainian together when relevant. Update UI strings in all three languages. Check links and preserve identifiers and units.
4. Inspect every staged path. Open a PR with Summary, Changes, Testing, Documentation, Compatibility, Known limitations and In-car verification. Identify skipped tests and distinguish desktop results from vehicle evidence.
5. External contributors should open a PR from a branch in their fork. Keep local SDK files outside Git. Use synthetic fixtures and inspect screenshots for personal data before publication.
