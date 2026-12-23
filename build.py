"""Build the universal macOS app and screen saver using Apple's command line tools."""
from pathlib import Path
import plistlib
import shutil
import stat
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / "build"
TARGET = BUILD / "Astra Maan 1.0"
COMMON = [
    "xcrun", "clang", "-O2", "-fobjc-arc", "-Wall", "-Wextra",
    "-mmacosx-version-min=13.0", "-arch", "arm64", "-arch", "x86_64",
    "-framework", "Cocoa", "-framework", "QuartzCore", "-framework", "ImageIO",
    "Source/AstraView.m", "Source/AstraInfo.m"
]


def bundle(saver):
    ext, exe = ("saver", "AstraSaver") if saver else ("app", "AstraMaan")
    path = TARGET / ("Astra Maan." + ext)
    contents = path / "Contents"
    resources = contents / "Resources"
    binaries = contents / "MacOS"
    for folder in (resources, binaries):
        folder.mkdir(parents=True, exist_ok=True)
    metadata = dict(
        CFBundleName="Astra Maan",
        CFBundleDisplayName="Astra Maan",
        CFBundleIdentifier="io.github.rpg86x.astra-maan." + ext,
        CFBundleVersion="1",
        CFBundleShortVersionString="1.0",
        CFBundleDevelopmentRegion="en",
        CFBundleLocalizations=["nl", "en"],
        CFBundleExecutable=exe,
        CFBundlePackageType="BNDL" if saver else "APPL",
        CFBundleIconFile="Astra.icns",
        CFBundleInfoDictionaryVersion="6.0",
        LSMinimumSystemVersion="13.0",
        NSHighResolutionCapable=True,
        NSPrincipalClass="AstraLunarScreenSaver" if saver else "NSApplication",
    )
    if not saver:
        metadata.update(NSQuitAlwaysKeepsWindows=False, NSSupportsAutomaticTermination=False)
    (contents / "Info.plist").write_bytes(plistlib.dumps(metadata))
    for name in ("moon.png", "sky.png", "Astra.icns"):
        shutil.copyfile(ROOT / "Assets" / name, resources / name)
    shutil.copyfile(ROOT / "LEESMIJ-README.txt", resources / "LEESMIJ-README.txt")
    specific = ["-bundle", "-framework", "ScreenSaver", "Source/Saver.m"] if saver else ["Source/Player.m"]
    subprocess.run(COMMON + specific + ["-o", str(binaries / exe)], cwd=ROOT, check=True)
    subprocess.run(["codesign", "--force", "--sign", "-", "--timestamp=none", str(path)], check=True)
    subprocess.run(["codesign", "--verify", "--strict", "--all-architectures", str(path)], check=True)


def main():
    if TARGET.exists():
        raise SystemExit("Move the previous 'build/Astra Maan 1.0' folder before rebuilding.")
    bundle(False)
    bundle(True)
    shutil.copyfile(ROOT / "LEESMIJ-README.txt", TARGET / "LEESMIJ-README.txt")
    archive = BUILD / "Astra-Maan-1.0-macOS.zip"
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as out:
        for path in sorted(TARGET.rglob("*")):
            if path.is_file() and not path.is_symlink() and path.name != ".DS_Store":
                info = zipfile.ZipInfo.from_file(path, path.relative_to(BUILD))
                mode = 0o755 if path.parent.name == "MacOS" else 0o644
                info.external_attr = (stat.S_IFREG | mode) << 16
                out.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    print(archive)


if __name__ == "__main__":
    main()
