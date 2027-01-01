"""测试页的文字改动后，重新裁剪它自己的两个字体。

用法：
  pip install fonttools brotli
  python tools/quiz-fonts.py 得意黑.woff2 NotoSansSC[wght].ttf
得意黑用完整字体；npm 的 @fontsource/smiley-sans 分成了几份，要先合并
"""
import pathlib
import subprocess
import sys
import tempfile
from fontTools.ttLib import TTFont

src = pathlib.Path(__file__).resolve().parent.parent / 'src/test'
chars = ''.join(sorted(set('意在板先，板随心动' + ''.join((src / f).read_text('utf-8') for f in ['index.html', 'quiz.js', 'page.js', '../feedback.js'])) | set(map(chr, range(32, 127)))))
with tempfile.TemporaryDirectory() as tmp:
    tmp = pathlib.Path(tmp)
    (tmp / 'c.txt').write_text(chars, 'utf-8')
    subprocess.run(['fonttools', 'varLib.instancer', sys.argv[2], 'wght=400:700', '-o', str(tmp / 'n.ttf')], check=True)
    for font, out in [(sys.argv[1], 'head'), (str(tmp / 'n.ttf'), 'text')]:
        subprocess.run(['pyftsubset', font, f'--text-file={tmp / "c.txt"}', '--flavor=woff2', f'--output-file={src / "fonts" / out}.woff2'], check=True)
# 得意黑的许可不允许改动后的版本继续叫原名，所以换掉名称
p = src / 'fonts/head.woff2'
f = TTFont(p)
for r in f['name'].names:
    if r.nameID in (1, 3, 4, 6, 16):
        r.string = 'MindSkiHead'
f.flavor = 'woff2'
f.save(p)
