"""Rebuild the Git-ready COMPLETE SOURCE package for Web, Godot and Unity."""
from pathlib import Path
import argparse, hashlib, json, zipfile
root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=root / 'dist' / 'NamChenXi_V53_COMPLETE_SOURCE.zip')
args = parser.parse_args()
destination = args.output.resolve()
excluded = {root / 'ASSET_MANIFEST.json', destination}

generated_roots = {
    ('EngineProjects', 'Godot4', '.godot'),
    ('EngineProjects', 'Godot4', 'builds'),
    ('EngineProjects', 'Unity', 'Library'),
    ('EngineProjects', 'Unity', 'Temp'),
    ('EngineProjects', 'Unity', 'Obj'),
    ('EngineProjects', 'Unity', 'Logs'),
    ('EngineProjects', 'Unity', 'UserSettings'),
    ('EngineProjects', 'Unity', 'Assets', 'ImportedSharedAssets'),
}


def included(path):
    relative = path.relative_to(root)
    if relative.parts[0] in {'dist', 'qa-output', '.git'} or '__pycache__' in relative.parts:
        return False
    return not any(relative.parts[:len(prefix)] == prefix for prefix in generated_roots)


def files():
    return sorted(p for p in root.rglob('*') if p.is_file() and p not in excluded
                  and included(p))
entries = [{'path': p.relative_to(root).as_posix(), 'bytes': p.stat().st_size,
            'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in files()]
manifest = {'version': 'V53 COMPLETE SOURCE', 'map_metres': [140,120], 'algorithm': 'SHA-256',
            'playable_complete_target': 'Web V53 at index.html',
            'engine_projects': {'godot': 'native port in progress', 'unity': 'authoring/import project'},
            'note': 'Manifest excludes itself, Git history, generated engine caches and compiled builds. All shipped source, assets and authoring files are included.',
            'files': entries}
(root / 'ASSET_MANIFEST.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
destination.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for directory in sorted(p for p in root.rglob('*') if p.is_dir() and included(p)):
        z.write(directory, directory.relative_to(root).as_posix()+'/')
    for p in files() + [root / 'ASSET_MANIFEST.json']:
        z.write(p, p.relative_to(root).as_posix())
with zipfile.ZipFile(destination) as z:
    if z.testzip(): raise RuntimeError('ZIP CRC check failed')
print(f'{destination}: {destination.stat().st_size} bytes; {len(entries)} hashed files + manifest')
