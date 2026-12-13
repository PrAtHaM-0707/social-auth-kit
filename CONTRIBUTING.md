# Contributing to `social-auth-kit`

Thank you for considering contributing to `social-auth-kit`!

## Development Setup
1. Fork the repository and clone your fork.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run tests and type checks:
   ```bash
   npm test
   npm run build
   npm run build:types
   ```

## Branching & Pull Requests
1. Create a branch from `main`:
   - `feat/<name>` for new features
   - `fix/<name>` for bug fixes
   - `docs/<name>` for documentation
   - `chore/<name>` for tooling/maintenance
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat: ...`, `fix: ...`, `docs: ...`).
3. Add or update unit tests in `tests/` for any code changes.
4. Ensure `npm test`, `npm run build`, and `npm run build:types` all pass before opening a Pull Request.
