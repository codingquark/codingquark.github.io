# Releasing Almanac at codingquark.com/almanac/

The live site uses the root of the website repository’s master branch on GitHub Pages. The HTML, fonts, artwork and downloads are static. Jekyll excludes this directory and the artwork generator. These commands need Python 3.11+ and curl. Only the final Git push publishes.

## Build on the release Mac

In the Almanac application repository, prepare a version bump on a work branch with `python3 scripts/bump-version.py X.Y.Z`. Use the actual next stable version. Review the two manifests and two locks, run both locked suites and merge through the normal release process. From the approved release commit, follow `docs/releasing.md` for toolchain setup and run the following with a fresh output path.

```sh
out="$HOME/Downloads/almanac-$(git rev-parse --short HEAD)"
scripts/release.sh "$out"
```

## Prepare the website

Use a dedicated website checkout based on the current origin/master. Keep other website changes separate. In the same shell run

```sh
cd "$HOME/workspace/codingquark-almanac-site"
git fetch origin
git merge --ff-only origin/master
python3 almanac/_release/release.py stage "$out"
python3 almanac/_release/release.py check
git diff -- almanac/index.html
git status --short
```

The staging command reads one checksum manifest and three archives. It checks the hashes, filenames, Mac version and basic package contents, updates both version labels, the links and sizes, then replaces the previous download set. Existing release filenames cannot be reused for changed binaries. Only the current version is linked and retained in the published tree. The previous commit preserves the prior set.

Preview with `python3 -m http.server 4317 --bind 127.0.0.1 --directory almanac` at <http://127.0.0.1:4317/>. Check the install requirements, screenshots and sample CLI output against the new release, especially after platform or feature changes. Stop the preview with Ctrl-C. Run `python3 -B almanac/_release/test_release.py` to exercise staging and rollback in temporary directories.

## Publish after approval

Review the entire outgoing range. A non-fast-forward rejection means the website advanced. Incorporate the new base and repeat the checks before pushing.

```sh
git add -- almanac/index.html almanac/downloads
git diff --cached --stat
git commit -m "Update the Almanac release and downloads" -- almanac/index.html almanac/downloads
git diff --stat origin/master HEAD
git push origin HEAD:master
```

After GitHub Pages finishes deploying, run `python3 almanac/_release/release.py verify` to re-download every public package, compare the hashes with this checkout, and confirm the live page points at this release. To roll back, revert the release commit on a current website branch, check the restored release, then publish the revert through the same process.
