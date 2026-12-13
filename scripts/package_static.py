"""Собирает статический dist в ZIP с POSIX-путями для Kimix."""
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parent.parent
source = root / "dist"
target = root / ".verification" / "whisper-site.zip"
target.parent.mkdir(exist_ok=True)
files = sorted(path for path in source.rglob("*") if path.is_file())
assert (source / "index.html").is_file(), "В dist отсутствует index.html"
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.relative_to(source).as_posix())
with zipfile.ZipFile(target) as archive:
    names = archive.namelist()
    assert "index.html" in names
    assert all("\\" not in name for name in names)
    assert all(not name.startswith(("dist/", ".git/", "node_modules/", "tests/")) for name in names)
assert target.stat().st_size <= 64 * 1024 * 1024, "Архив превышает 64 МиБ"
print(f"Архив проверен: {len(files)} файлов, {target.stat().st_size} байт; {target}")
