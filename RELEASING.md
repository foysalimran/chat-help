# Releasing ChatHelp

Pushing a version tag deploys to WordPress.org through GitHub Actions.

## First release only

Delete this section after the first live release.

`deploy.yml` starts with `dry-run: true`, so nothing reaches WordPress.org yet.

1. Follow "Every release" below.
2. Open Actions → the run → Deploy → expand "Deploy to WordPress.org" → the nested `deploy.sh`. Check for:
   - no `E170001`
   - `Using .distignore`
   - no `D` lines (the long `A tags/...` list is just the checkout)
   - `M` only on expected files, plus `A trunk/vendor/composer/LICENSE`
   - `Dry run: Files not committed.`
3. Go live, replacing `X.Y.Z` with the version:

   ```bash
   sed -i '' '/dry-run: true/d' .github/workflows/deploy.yml
   git add -A && git commit -m "Turn off deploy dry run" && git push origin main
   ```

   Delete the draft GitHub release, then re-push the tag:

   ```bash
   git tag -d X.Y.Z && git push origin :refs/tags/X.Y.Z && git tag X.Y.Z && git push origin X.Y.Z
   ```

4. The log should end with "Committed revision". Check wordpress.org, then publish the draft release.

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

4. Build, commit, tag and push:

   ```bash
   yarn install && yarn build
   git add -A && git commit -m "Release X.Y.Z" && git tag X.Y.Z && git push origin main --tags
   ```

5. Watch the run in Actions, then publish the draft GitHub release.

## Rules

- The commit message must start with `Release `. That stops the readme and assets workflow from running on a release commit.
- Tags have no `v` prefix: `3.7.2`, not `v3.7.2`.
- `Stable tag` only changes in release commits.
- Readme or `.wordpress-org/` changes pushed to `main` go live on WordPress.org without a release.
