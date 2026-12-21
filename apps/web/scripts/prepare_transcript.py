"""Install the optional offline English recognizer. Run once from apps/web.
Only fetches public model/runtime assets. The live mic never uses this script.
"""
import base64
import hashlib
import io
import os
from pathlib import Path
import re
import tarfile
from urllib.request import urlopen
import zipfile

dest = Path(__file__).resolve().parents[1] / "public/pulse-voice"
dest.mkdir(exist_ok=True)
cache = os.getenv("VOSK_INSTALL_CACHE")


def download(url, name, digest):
    data = (Path(cache) / name).read_bytes() if cache else urlopen(url, timeout=240).read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Unexpected file checksum for " + name)
    return io.BytesIO(data)


with tarfile.open(fileobj=download(
    "https://registry.npmjs.org/vosk-browser/-/vosk-browser-0.0.8.tgz",
    "vosk-browser-0.0.8.tgz",
    "fd16fc7e64c935d7a79cf07c8f67d84232b6485376a59144af8a234979a9a4b4",
)) as archive:
    script = archive.extractfile("package/dist/vosk.js").read()


# Vosk normally caches the unpacked model in IndexedDB. Keep it in the
# worker's volatile filesystem instead. Fail closed if upstream code changes.
def memory_only(match):
    worker = base64.b64decode(match[0])
    for statement in [
        b"this.Vosk.FS.mount(this.Vosk.IDBFS, {}, storagePath);",
        b"return this.Vosk.syncFilesystem(true);",
        b"return this.Vosk.syncFilesystem(false);",
    ]:
        if worker.count(statement) != 1:
            raise ValueError("Unexpected Vosk storage initialization")
        worker = worker.replace(statement, b"")
    worker = worker.replace(b"this.model.delete();", b"if(this.model) this.model.delete();")
    return base64.b64encode(worker)


script, count = re.subn(rb"[A-Za-z0-9+/=]{100000,}", memory_only, script)
if count != 1:
    raise ValueError("Missing Vosk worker")
notice = b"// vosk-browser 0.0.8 (Apache-2.0). Modified to disable persistent storage.\n"
(dest / "recognizer.js").write_bytes(notice + script)

with zipfile.ZipFile(download(
    "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip",
    "model.zip",
    "30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498",
)) as model, tarfile.open(dest / "english.tar.gz", "w:gz", compresslevel=3) as out:
    for item in model.infolist():
        entry = tarfile.TarInfo("model/" + item.filename.split("/", 1)[1])
        if item.is_dir():
            entry.type = tarfile.DIRTYPE
            entry.mode = 0o755
            out.addfile(entry)
            continue
        entry.size = item.file_size
        with model.open(item) as src:
            out.addfile(entry, src)
