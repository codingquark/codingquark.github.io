"""Prepare and check an Almanac download page. Never commit or publish."""
import argparse
from functools import partial
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import plistlib
import re
import shutil
import subprocess
import tarfile
import tempfile
import zipfile

SITE = Path(__file__).resolve().parents[1]
PUBLIC = "https://codingquark.com/almanac/"
VERSION = r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)"
TARGETS = ("macos-universal.zip", "linux-x86_64.tar.gz", "linux-arm64.tar.gz")
SUMS = "SHA256SUMS.txt"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def version_of(folder):
    manifests = list(folder.glob("almanac-*-SHA256SUMS.txt"))
    require(len(manifests) == 1, f"Expected one release manifest in {folder}")
    match = re.fullmatch(rf"almanac-({VERSION})-SHA256SUMS\.txt", manifests[0].name)
    require(match, "Expected a release version like 0.1.4")
    return match[1]


def filenames(version):
    return [f"almanac-{version}-{target}" for target in (*TARGETS, SUMS)]


def inspect_package(path, version):
    """Check archive layout without extracting files or running a downloaded binary."""
    if path.suffix == ".zip":
        root = path.stem + "/"
        app = root + "Almanac.app/Contents/"
        with zipfile.ZipFile(path) as archive:
            info = plistlib.loads(archive.read(app + "Info.plist"))
            require(info["CFBundleShortVersionString"] == version, "Wrong Mac app version")
            for name in (root + "almanac", root + "CLI.txt", app + "MacOS/almanac-desktop"):
                require(archive.getinfo(name).file_size, f"Empty {name}")
    else:
        root = path.name.removesuffix(".tar.gz") + "/"
        with tarfile.open(path, "r:gz") as archive:
            for name in ("almanac", "almanac-desktop", "CLI.txt"):
                entry = archive.getmember(root + name)
                require(entry.isfile() and entry.size, f"Missing {root + name}")


def validate(folder):
    version = version_of(folder)
    *packages, manifest = filenames(version)
    for name in (*packages, manifest):
        path = folder / name
        require(path.is_file() and not path.is_symlink(), f"Missing or linked file: {name}")
    sums = (folder / manifest).read_text().splitlines()
    require(len(sums) == len(packages), "Expected three checksums")
    for name in packages:
        path = folder / name
        require(f"{digest(path)}  {name}" in sums, f"Bad or missing checksum: {name}")
        require(path.stat().st_size < 100 * 1024**2, f"Archive too large for this repository: {name}")
        inspect_package(path, version)
    return version


def render(page, folder, version):
    """Change only release fields. Fail if a design edit removed or duplicated one."""
    def replace(pattern, text):
        nonlocal page
        page, count = re.subn(pattern, lambda _: text, page)
        require(count == 1, f"Expected one field matching {pattern}")

    replace(rf'(?<=class="meta">v){VERSION}', version)
    replace(rf'(?<=</svg>Version ){VERSION}', version)
    for target, name in zip((*TARGETS, SUMS), filenames(version)):
        url = f'downloads/{name}'
        replace(rf'(?<=href=")downloads/almanac-{VERSION}-{re.escape(target)}(?=")', url)
        if target != SUMS:
            label = "ZIP" if name.endswith(".zip") else "TAR.GZ"
            size = (folder / name).stat().st_size / 1024**2
            pattern = rf'(href="{re.escape(url)}">[^<]*<strong>[^<]+</strong><span>[^<]+</span><small>)[^<]*(?=</small>)'
            page, count = re.subn(pattern, lambda m: f"{m[1]}{label} · {size:.1f} MiB", page)
            require(count == 1, f"Missing download size for {name}")
    return page


def check(site):
    folder = site / "downloads"
    version = validate(folder)
    page = (site / "index.html").read_text()
    require(render(page, folder, version) == page, "Versions, filenames or sizes disagree")
    return version


def stage(site, source):
    folder = site / "downloads"
    index = site / "index.html"
    require(not folder.is_symlink() and not index.is_symlink(), "Refusing linked site files")
    old = check(site)
    new = validate(source)
    if new == old:
        require(all(digest(source / n) == digest(folder / n) for n in filenames(old)),
                "These filenames are already in use with different contents. Bump the version.")
        return old
    require(tuple(map(int, new.split("."))) > tuple(map(int, old.split("."))), "Version must increase")
    require({p.name for p in folder.iterdir()} == set(filenames(old)), "Unexpected files in downloads")
    with tempfile.TemporaryDirectory(dir=site, prefix="_stage-") as temp:
        scratch = Path(temp)
        incoming = scratch / "downloads"
        incoming.mkdir()
        for name in filenames(new):
            shutil.copyfile(source / name, incoming / name)
        page = render(index.read_text(), incoming, new)
        (scratch / "index.html").write_text(page)
        check(scratch)
        # Keep the previous complete release until both replacements succeed.
        backup = scratch / "previous"
        folder.rename(backup)
        try:
            incoming.rename(folder)
            os.replace(scratch / "index.html", index)
        except BaseException:
            if folder.exists():
                folder.rename(incoming)
            backup.rename(folder)
            raise
    return new


def preview(site):
    """Serve a checked local snapshot without exposing the repository."""
    version = check(site)
    with tempfile.TemporaryDirectory() as root:
        snapshot = Path(root) / "almanac"
        (snapshot / "downloads").mkdir(parents=True)
        shutil.copytree(site / "assets", snapshot / "assets")
        for name in ("index.html", "site.css", "site.js", *("downloads/" + n for n in filenames(version))):
            shutil.copyfile(site / name, snapshot / name)
        check(snapshot)
        handler = partial(SimpleHTTPRequestHandler, directory=root)
        with ThreadingHTTPServer(("127.0.0.1", 4318), handler) as server:
            print(f"Almanac {version} at http://127.0.0.1:4318/almanac/ — Ctrl-C to stop", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                return version


def verify_live(site):
    version = check(site)
    with tempfile.TemporaryDirectory() as temp:
        preview = Path(temp)
        (preview / "downloads").mkdir()
        for name in ["index.html", *("downloads/" + n for n in filenames(version))]:
            url = PUBLIC if name == "index.html" else PUBLIC + name
            subprocess.run(["curl", "-fsS", "--retry", "2", "--max-time", "180",
                            "-o", str(preview / name), url], check=True)
            if name != "index.html":
                require(digest(preview / name) == digest(site / name), f"Live mismatch: {name}")
        require(check(preview) == version, "Live page has a different release")
    return version


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("stage", help="Update the local site only").add_argument("folder", type=Path)
    commands.add_parser("check", help="Check the local page, packages and hashes")
    commands.add_parser("preview", help="Serve a checked snapshot on localhost")
    commands.add_parser("verify", help="Fetch and check the public release")
    args = parser.parse_args()
    try:
        if args.action == "stage":
            release = stage(SITE, args.folder)
        elif args.action == "preview":
            release = preview(SITE)
        elif args.action == "verify":
            release = verify_live(SITE)
        else:
            release = check(SITE)
    except (OSError, ValueError, KeyError, tarfile.TarError, zipfile.BadZipFile,
            plistlib.InvalidFileException, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(f"{args.action} OK — Almanac {release}")
