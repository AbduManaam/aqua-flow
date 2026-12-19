"""Check the current Firebase credential against source, public files and release artifacts."""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED


def require(ok):
    if not ok:
        raise ValueError()


def markers():
    settings = Path(".env.local").read_text(encoding="utf-8-sig")
    path = Path(re.search(r"(?m)^GOOGLE_APPLICATION_CREDENTIALS=(.+)$", settings)[1].strip().strip("\"'"))
    require(path.is_absolute() and not path.resolve().is_relative_to(Path.cwd()))
    raw = path.read_bytes()
    key = json.loads(raw)
    require(key["type"] == "service_account" and key["project_id"] == "aquaflow-c504d")
    body = "".join(s for s in key["private_key"].splitlines() if not s.startswith("-"))
    require(len(body) > 256)
    values = [key["client_email"], key["private_key_id"], path.as_posix(), str(path)]
    # Use interior fragments, avoiding common private-key prefixes. Also check binary DER.
    values.extend(body[i:i + 40] for i in (128, 384, 640))
    tokens = [v.encode() for v in values] + [v.encode("utf-16le") for v in values]
    tokens.append(base64.b64decode(body)[96:128])
    for doc in (raw, json.dumps(key, separators=(",", ":")).encode()):
        tokens.append(base64.b64encode(doc)[256:328])
    tokens.extend(v.strip("\"'").encode() for k, v in re.findall(r"(?m)^([A-Z0-9_]+)=(.+)$", settings)
                  if len(v.strip("\"'")) > 8 and not k.startswith("VITE_")
                  and re.search(r"SECRET|TOKEN|PRIVATE_KEY|API_KEY|ADMIN_JSON|DEMO_EMAIL|DEMO_SMS", k))
    if os.environ.get("AQUAFLOW_DEMO_FOLDER"):
        logins = json.loads((Path(os.environ["AQUAFLOW_DEMO_FOLDER"]) / "accounts.json").read_bytes())
        for role in ("customer", "admin", "dealer"):
            tokens.extend(logins[role][field].encode() for field in ("email", "password", "uid"))
        signup = Path(os.environ["AQUAFLOW_DEMO_FOLDER"]) / "registration.json"
        if signup.is_file():
            identity = json.loads(signup.read_bytes())
            tokens.extend(identity[field].encode() for field in ("email", "password"))
        print("Demo login checks enabled")
    require(all(len(t) >= 16 for t in tokens[:8]))
    return tokens


def source():
    result = subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"])
    return [Path(p.decode()) for p in result.split(b"\0") if p]


def review(name, data, tokens):
    require(not re.search(r"(^|/)(\.env(?!\.example$)|\.vercel/|\.social-runs/|google-services\.json|accounts\.json|"
                          r".*firebase-admin.*\.json$|.*service[-_]?account.*\.json$)|\.(pem|p12|jks|key)$",
                          name, re.I))
    require(not any(token in data for token in tokens))
    require(not re.search(rb"-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----", data))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--stage", type=Path)
    parser.add_argument("--build-log", action="store_true", help="Check Vercel build output on stdin")
    parser.add_argument("--runtime-log", action="store_true", help="Check recent Vercel function output on stdin")
    parser.add_argument("--package", help="New AquaFlow-source-*.zip filename inside tmp")
    args = parser.parse_args()
    tokens = markers()
    if args.build_log or args.runtime_log:
        data = sys.stdin.buffer.read()
        if args.build_log:
            require(b"PASS Firebase Admin Auth and Firestore reads (hosted)" in data)
        else:
            require(b"/api/status" in data)
        review("deployment.log", data, tokens)
        print("PASS deployment log scan", "build" if args.build_log else "runtime")
        return
    paths = source()
    require(paths)
    groups = {"Git index and nonignored files": paths,
              "frontend": [f for f in Path("dist").rglob("*") if f.is_file()],
              "project logs": [p for p in Path(".").glob("*.log")]}
    if args.stage:
        groups["deployment"] = [f for f in args.stage.rglob("*") if f.is_file()]
        require(len(groups["deployment"]) == 27)
    for category, files in groups.items():
        if category == "frontend":
            require(all(Path("dist", build, "index.html").is_file() for build in ("admin", "mobile")))
        for f in files:
            require(f.is_file() and not f.is_symlink())
            review(f.as_posix(), f.read_bytes(), tokens)
        print("PASS", category, len(files))
    apks = list(Path("android/app/build/outputs/apk").rglob("*.apk"))
    require(apks)
    if args.package:
        require(re.fullmatch(r"AquaFlow-source-[a-zA-Z0-9-]+\.zip", args.package))
        target = Path("tmp", args.package)
        # Check the exact bytes being added, even if files changed since the first scan.
        with ZipFile(target, "x", compression=ZIP_DEFLATED) as archive:
            for p in paths:
                require(not p.is_symlink())
                data = p.read_bytes()
                review(p.as_posix(), data, tokens)
                archive.writestr(p.as_posix(), data)
    for f in apks + sorted(Path("tmp").glob("AquaFlow-source-*.zip")):
        with ZipFile(f) as archive:
            for item in archive.infolist():
                review(item.filename, archive.read(item), tokens)
            if args.package and f == target:
                require(len(archive.infolist()) == len(paths))
                require(all(archive.read(p.as_posix()) == p.read_bytes() for p in paths))
            print("PASS", f.name, len(archive.infolist()), "entries")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        sys.exit("Audit incomplete or sensitive content detected. Withhold release and inspect privately.")
