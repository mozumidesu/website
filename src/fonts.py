#!/usr/bin/env python3
"""Copies the web fonts the site needs and writes assets/css/fonts.css.
Japanese is subset to the characters the site actually uses."""
import pathlib, re, shutil, subprocess
from fontTools.ttLib import TTFont

X = pathlib.Path('/tmp/claude-0/fonts/x')
P = pathlib.Path(__file__).resolve().parent.parent / 'public'
OUT = P / 'assets/fonts'
OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.glob('*.woff2'):
    f.unlink()

def pkg(name):
    return next(X.glob(f'fontsource-{name}-*/package/files'))

RANGES = {}
def ranges_of(css_path):
    css = pathlib.Path(css_path).read_text()
    for m in re.finditer(r'/\* ([\w-]+?)-(?:\d{3}|wght|standard)-normal \*/\s*@font-face\s*\{[^}]*?unicode-range:\s*([^;]+);', css):
        RANGES.setdefault(m.group(1), m.group(2).strip())
for css in X.glob('fontsource-*/package/*.css'):
    ranges_of(css)

def rng(family_prefix, subset):
    key = f'{family_prefix}-{subset}'
    return RANGES[key]

faces = []
def face(family, file, weight, urange, extra=''):
    faces.append(f"@font-face{{font-family:\"{family}\";src:url(../fonts/{file}) format(\"woff2\");font-weight:{weight};font-style:normal;font-display:swap;unicode-range:{urange};{extra}}}")

def copy(src_dir, fname, dst):
    shutil.copy(src_dir / fname, OUT / dst)
    return dst

# characters used across the site (pages, dictionaries, scripts)
text = ''
for f in list(P.rglob('*.html')) + list((P / 'assets/i18n').glob('*.js')) + list((P / 'assets/js').glob('*.js')):
    text += f.read_text()
cjk = lambda c: 0x3000 <= ord(c) <= 0x30FF or 0x3400 <= ord(c) <= 0x9FFF or 0xFF00 <= ord(c) <= 0xFFEF
used = {c for c in text if cjk(c)}
hangul = lambda c: 0xAC00 <= ord(c) <= 0xD7A3 or 0x3130 <= ord(c) <= 0x318F
korean_chars = {c for c in text if hangul(c)}
kana = {chr(c) for c in list(range(0x3000, 0x3040)) + list(range(0x3041, 0x3097)) + list(range(0x309B, 0x30FF))}
decor_chars = set('茂住翻訳自己紹介連絡本音機能鍵導入質問電報助歳') | set('イヴァン伊万こんにちは你好') \
    | set('アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン') \
    | set('言語文字翻訳話中心大小山川水火木金土日月人口手目耳')
full_chars = (used | kana) - decor_chars

def urange_of(chars):
    cps = sorted(ord(c) for c in chars)
    out, start, prev = [], None, None
    for cp in cps:
        if start is None: start = prev = cp
        elif cp == prev + 1: prev = cp
        else:
            out.append((start, prev)); start = prev = cp
    if start is not None: out.append((start, prev))
    return ','.join(f'U+{a:04X}' if a == b else f'U+{a:04X}-{b:04X}' for a, b in out)

def subset(src, chars, dst):
    (OUT / 'chars.txt').write_text(''.join(sorted(chars)))
    subprocess.run(['pyftsubset', str(src), f'--text-file={OUT / "chars.txt"}', '--flavor=woff2',
                    f'--output-file={OUT / dst}', '--layout-features=*', '--no-hinting', '--desubroutinize'], check=True)
    (OUT / 'chars.txt').unlink()
    have = set(chr(c) for c in TTFont(OUT / dst).getBestCmap())
    return have & chars

dela, zen, plexar, plexth, mono, onest = pkg('dela-gothic-one'), pkg('zen-kaku-gothic-new'), pkg('ibm-plex-sans-arabic'), pkg('ibm-plex-sans-thai'), pkg('variable-martian-mono'), pkg('variable-onest')
plexkr = pkg('ibm-plex-sans-kr')

# display: Dela Gothic One + bold Arabic and Thai for their scripts
latin_sets = ['cyrillic', 'vietnamese', 'latin-ext', 'latin']  # latin last: it wins the codepoints latin-ext also claims
for fam in ['ZL Display', 'ZL Display Latin']:
    for s in latin_sets:
        fn = copy(dela, f'dela-gothic-one-{s}-400-normal.woff2', f'dela-{s}.woff2')
        face(fam, fn, 400, rng('dela-gothic-one', s))
    fn = copy(plexar, 'ibm-plex-sans-arabic-arabic-700-normal.woff2', 'plexar-arabic-700.woff2')
    face(fam, fn, 400, rng('ibm-plex-sans-arabic', 'arabic'))
    fn = copy(plexth, 'ibm-plex-sans-thai-thai-700-normal.woff2', 'plexth-thai-700.woff2')
    face(fam, fn, 400, rng('ibm-plex-sans-thai', 'thai'))
    got = subset(plexkr / 'ibm-plex-sans-kr-korean-700-normal.woff2', korean_chars, 'plexkr-korean-700.woff2')
    face(fam, 'plexkr-korean-700.woff2', 400, urange_of(got))
dsrc = dela / 'dela-gothic-one-japanese-400-normal.woff2'
got = subset(dsrc, decor_chars, 'dela-ja-decor.woff2')
face('ZL Display', 'dela-ja-decor.woff2', 400, urange_of(got))
got = subset(dsrc, full_chars, 'dela-ja.woff2')
face('ZL Display', 'dela-ja.woff2', 400, urange_of(got))

# text: one family per script. Faces of one family that differ in weight are matched as separate groups, so the
# Arabic, Thai and Korean faces at exactly 400, 500 and 700 took those weights away from the variable Onest face
# beside them, and Latin text fell to the system's Chinese font, whose quotation marks are full-width. Every family
# below has the same weights in all of its faces; the stack in 10-base.css names them in order
for s in ['cyrillic', 'vietnamese', 'latin-ext', 'latin']:  # latin last: it wins the codepoints latin-ext also claims
    fn = copy(onest, f'onest-{s}-wght-normal.woff2', f'onest-{s}.woff2')
    face('ZL Text', fn, '100 900', rng('onest', s))

# Onest's quotation marks carry 0.07 em of space on each side, so “a word” reads loosely. A small copy of just
# those marks, with the space cut to 0.02 em, is declared after the Latin face and wins them; the shapes and the
# weight axis stay as they are
def tight_quotes(src, dst, side=20):
    subprocess.run(['pyftsubset', str(src), '--unicodes=U+2018-201F', '--flavor=woff2', f'--output-file={OUT / dst}',
                    '--layout-features=', '--no-hinting'], check=True)
    font = TTFont(OUT / dst)
    glyf, hmtx = font['glyf'], font['hmtx']
    for cp, name in font.getBestCmap().items():
        g = glyf[name]
        if g.isComposite() or not g.numberOfContours:
            continue
        g.recalcBounds(glyf)
        g.coordinates.translate((side - g.xMin, 0))
        g.recalcBounds(glyf)
        hmtx[name] = (g.xMax + side, side)
    font.flavor = 'woff2'
    font.save(OUT / dst)
    return set(chr(c) for c in font.getBestCmap())
got = tight_quotes(onest / 'onest-latin-wght-normal.woff2', 'onest-quotes.woff2')
face('ZL Text', 'onest-quotes.woff2', '100 900', urange_of(got))

for w in (400, 500, 700):
    fn = copy(plexar, f'ibm-plex-sans-arabic-arabic-{w}-normal.woff2', f'plexar-arabic-{w}.woff2')
    face('ZL Text Arabic', fn, w, rng('ibm-plex-sans-arabic', 'arabic'))
    fn = copy(plexth, f'ibm-plex-sans-thai-thai-{w}-normal.woff2', f'plexth-thai-{w}.woff2')
    face('ZL Text Thai', fn, w, rng('ibm-plex-sans-thai', 'thai'))
    got = subset(plexkr / f'ibm-plex-sans-kr-korean-{w}-normal.woff2', korean_chars, f'plexkr-korean-{w}.woff2')
    face('ZL Text Korean', f'plexkr-korean-{w}.woff2', w, urange_of(got))
# Japanese: Zen Kaku Gothic New; Chinese pages leave this family out and take the system's Chinese face
zen_decor = set('翻訳自己紹介連絡本音機能鍵導入質問電報助')
got = subset(zen / 'zen-kaku-gothic-new-japanese-700-normal.woff2', zen_decor, 'zen-ja-decor-700.woff2')
face('ZL Text Japanese', 'zen-ja-decor-700.woff2', 700, urange_of(got))
for w in (400, 700):
    chars = (used | kana) - (zen_decor if w == 700 else set())
    got = subset(zen / f'zen-kaku-gothic-new-japanese-{w}-normal.woff2', chars, f'zen-ja-{w}.woff2')
    face('ZL Text Japanese', f'zen-ja-{w}.woff2', w, urange_of(got))


# mono: Martian Mono, variable weight and width
for s in ['cyrillic', 'latin-ext', 'latin']:
    fn = copy(mono, f'martian-mono-{s}-standard-normal.woff2', f'martian-{s}.woff2')
    face('ZL Mono', fn, '100 800', rng('martian-mono', s), 'font-stretch:75% 112.5%;')

(P / 'assets/css/fonts.css').write_text('/* fonts: Dela Gothic One, Onest, Zen Kaku Gothic New, Martian Mono (SIL OFL 1.1); IBM Plex Sans Arabic, Thai and KR (SIL OFL 1.1) */\n' + '\n'.join(faces) + '\n')
total = sum(f.stat().st_size for f in OUT.glob('*.woff2'))
print(len(faces), 'faces;', len(list(OUT.glob('*.woff2'))), 'files;', total // 1024, 'KB total')
for f in sorted(OUT.glob('*ja*')): print(' ', f.name, f.stat().st_size // 1024, 'KB')
