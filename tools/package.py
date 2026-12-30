"""Package just the audited manifest and verify the archived bytes."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import re

folder = Path('kit')
dest = Path('Dustwave-Friends-14.0.zip')
manifest = (folder / 'SHA256SUMS').read_bytes()
files = {}
for entry in manifest.decode('utf-8').splitlines():
    digest, name = entry.split('  ', 1)
    if (not re.fullmatch(r'(?:(?:ui4|ui5)/)?[\w .-]+', name)
            or name in files or '..' in name or name.startswith('.') and name != '.dockerignore'
            or not re.search(r'\.(?:m?js|txt|css|py|cmd|md|html|webmanifest|png|svg|yaml)$|^(?:Dockerfile|\.dockerignore|package(?:-lock)?\.json)$', name)):
        raise ValueError('Unexpected file ' + name)
    source = folder / name
    data = source.read_bytes()
    if source.is_symlink() or not source.resolve().is_relative_to(folder.resolve()) or sha256(data).hexdigest() != digest:
        raise ValueError('Source changed since build ' + name)
    files[name] = data
files['SHA256SUMS'] = manifest
if set(files) != {f.relative_to(folder).as_posix() for f in folder.rglob('*') if f.is_file()}:
    raise ValueError('Unexpected files in staging')
prefix = 'Dustwave-Friends-14.0/'
with ZipFile(dest, 'w') as z:
    for name, data in sorted(files.items()):
        info = ZipInfo(prefix + name)
        info.external_attr = 0o100644 << 16
        info.create_system = 3
        z.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(dest) as z:
    if z.testzip() or len(z.namelist()) != len(files):
        raise ValueError('Incomplete ZIP')
    for name, data in files.items():
        if z.read(prefix + name) != data:
            raise ValueError('ZIP mismatch ' + name)
print(f'{dest} - {len(files)} verified files - {dest.stat().st_size:,} bytes')
print('SHA256', sha256(dest.read_bytes()).hexdigest())
