# Contributing

1. Pick a task from [Wave issues](../wave-issues.md) and comment that you are on it.
2. Branch from `main` and use Conventional Commits.
3. Run `npm run typecheck && npm run lint && npm test && npm run build`.
4. Keep the message codec compatible with `portage-contracts`: change the golden vector in all
   three implementations together.
5. Open a pull request that says `Closes #<issue>`.

No secrets in code, tests or logs. Inject `fetch` and clocks so tests stay offline. The full text
is `CONTRIBUTING.md` at the repository root.
