"""Small fake archives for local release rehearsals. No network or compilation."""
import io
import plistlib
import tarfile
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import release


def fixture(folder, version):
    folder.mkdir()
    *packages, manifest = release.filenames(version)
    mac, *linux = packages
    prefix = mac.removesuffix(".zip") + "/"
    app = prefix + "Almanac.app/Contents/"
    with zipfile.ZipFile(folder / mac, "w") as archive:
        archive.writestr(app + "Info.plist", plistlib.dumps({"CFBundleShortVersionString": version}))
        for name in (prefix + "almanac", prefix + "CLI.txt", app + "MacOS/almanac-desktop"):
            archive.writestr(name, b"example")
    for package in linux:
        with tarfile.open(folder / package, "w:gz") as archive:
            for name in ("almanac", "CLI.txt", "almanac-desktop"):
                entry = tarfile.TarInfo(package.removesuffix(".tar.gz") + "/" + name)
                entry.size = 1
                archive.addfile(entry, io.BytesIO(b"x"))
    (folder / manifest).write_text("".join(f"{release.digest(folder / p)}  {p}\n" for p in packages))


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.site = Path(temp.name)
        self.current = self.site / "downloads"
        self.source = self.site / "build"
        fixture(self.current, "0.9.9")
        fixture(self.source, "0.10.0")
        self.page = self.site / "index.html"
        page = (release.SITE / "index.html").read_text()
        self.page.write_text(release.render(page, self.current, "0.9.9"))

    def test_update_then_repeat(self):
        self.assertEqual(release.stage(self.site, self.source), "0.10.0")
        self.assertNotIn("0.9.9", self.page.read_text())
        self.assertEqual(release.stage(self.site, self.source), "0.10.0")
        self.assertEqual(release.check(self.site), "0.10.0")

    def test_bad_hash_or_missing_package(self):
        file = next(self.source.glob("*.zip"))
        file.write_bytes(b"damaged")
        with self.assertRaisesRegex(ValueError, "checksum"):
            release.stage(self.site, self.source)
        file.unlink()
        with self.assertRaisesRegex(ValueError, "Missing"):
            release.stage(self.site, self.source)
        self.assertEqual(release.check(self.site), "0.9.9")

    def test_unexpected_files(self):
        extra = self.current / "personal.txt"
        extra.write_text("keep")
        with self.assertRaisesRegex(ValueError, "Unexpected"):
            release.stage(self.site, self.source)
        self.assertEqual(extra.read_text(), "keep")

    def test_rollback_on_failed_page_write(self):
        with patch("release.os.replace", side_effect=OSError("disk full")):
            with self.assertRaises(OSError):
                release.stage(self.site, self.source)
        self.assertEqual(release.check(self.site), "0.9.9")


if __name__ == "__main__":
    unittest.main()
