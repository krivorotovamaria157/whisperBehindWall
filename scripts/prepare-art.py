from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'assets' / 'official'
OUT.mkdir(parents=True, exist_ok=True)


def save(source, name, crop=None, size=None, quality=88, sharpen=False):
    image = Image.open(ROOT / source).convert('RGB')
    if crop:
        image = image.crop(crop)
    if size:
        image = image.resize(size, Image.Resampling.LANCZOS)
    if sharpen:
        image = ImageEnhance.Contrast(image).enhance(1.07)
        image = image.filter(ImageFilter.UnsharpMask(radius=1.4, percent=115, threshold=3))
    image.save(OUT / name, 'WEBP', quality=quality, method=6)
    print(name, image.size)


save('references/pdf-images/page-07-X182.png', 'manor-board.webp', (311, 694, 724, 1014), (1320, 1024), 92, True)
save('references/official-source/TS-Gamesetup01-1.png', 'manor-setup.webp', size=(1400, 928))
save('references/official-source/TS-02-StarringKillers-1.png', 'butcher.webp', (390, 470, 770, 1110), (570, 960))
save('references/tesera/Tz86JRgEDbc.jpg', 'survivor.webp', (115, 278, 400, 595), (480, 534))
save('references/tesera/F1snyaEnmT4.jpg', 'item-key.webp', (228, 44, 405, 286), (320, 434))
save('references/tesera/Tz86JRgEDbc.jpg', 'item-toolbox.webp', (143, 48, 289, 179), (360, 322))
save('references/tesera/Tz86JRgEDbc.jpg', 'item-fertilizer.webp', (327, 46, 477, 181), (360, 324))
save('references/tesera/Tz86JRgEDbc.jpg', 'item-axe.webp', (501, 43, 661, 180), (360, 308))
save('references/tesera/FtH922B6zs8.jpg', 'item-herb.webp', (463, 105, 673, 238), (380, 240))
save('references/tesera/F1snyaEnmT4.jpg', 'item-cloth.webp', (118, 24, 277, 189), (360, 373))
save('references/tesera/6b_NJSdFvCM.jpg', 'killer-board.webp', (0, 90, 495, 535), (700, 629))
