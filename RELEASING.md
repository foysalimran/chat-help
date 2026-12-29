# Releasing ChatHelp

Pushing a version tag deploys to WordPress.org through GitHub Actions.

## Every release

Run everything from the plugin root.

1. Set the new version in all of these. The deploy fails if the first three don't match the tag:
   - `Version:` in `chat-whatsapp.php`
   - `CHAT_HELP_VERSION` in `chat-whatsapp.php`
   - `Stable tag:` in `readme.txt`, plus a changelog entry
   - the same changelog entry at the top of `changelog.txt` (the full history). WordPress.org caps the readme's changelog at 5,000 words: when it grows long, drop the oldest releases from `readme.txt` and move the "For releases before…" line up. They stay in `changelog.txt`.
   - `version` in `package.json` (gulp names the zip from it)
2. If the admin UI changed, build it with yarn:

   ```bash
   cd chat-help-react && yarn install && yarn build && cd ..
   ```

3. If the Gutenberg block changed, build it with yarn:

   ```bash
   cd src/Frontend/blocks && yarn install && yarn build && cd ../../..
   ```

4. Build with `yarn install && yarn build`. Commit on a release branch and push it. `main` only takes pull requests, and only when `php70` is green. Open a pull request into `main` titled `Release X.Y.Z`, and merge it with a commit message that starts with `Release `:

   ```bash
   gh pr merge <number> --merge --subject "Release X.Y.Z"
   ```

   Wait until `php70` is green on `main` too, then tag that commit (no `v` prefix). Only the repository owner can push tags. Pushing the tag starts the release:

   ```bash
   git switch main && git pull
   git tag X.Y.Z && git push origin X.Y.Z
   ```

5. Watch the run in Actions, then publish the draft GitHub release.

## Rules

- The commit message must start with `Release `. That stops the readme and assets workflow from running on a release commit.
- Tags have no `v` prefix: `3.7.2`, not `v3.7.2`.
- `Stable tag` only changes in release commits.
- Readme or `.wordpress-org/` changes pushed to `main` go live on WordPress.org without a release.

## This repository is public

Never commit customer details, passwords, server names, internal plans or private email addresses. Commit with GitHub's hidden `@users.noreply.github.com` address.
