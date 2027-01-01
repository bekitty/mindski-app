"""页面出现新字后，重新裁剪中文字体。

用法：
  pip install fonttools brotli
  python tools/subset-fonts.py NotoSansSC[wght].ttf
字体原件：https://github.com/google/fonts/tree/main/ofl/notosanssc
"""
import pathlib
import subprocess
import sys
import tempfile

src = pathlib.Path(__file__).resolve().parent.parent / 'src'
text = ''.join((src / f).read_text('utf-8') for f in ['index.html', 'app.js', 'lang.js', 'lessons.js', 'drills.js', 'feedback.js', 'share.js', 'board.js', 'sky.js', 'pose.js', 'ride-lessons.js'])
chars = ''.join(sorted(set(text) | set(map(chr, range(32, 127)))))

with tempfile.TemporaryDirectory() as tmp:
    tmp = pathlib.Path(tmp)
    (tmp / 'chars.txt').write_text(chars, 'utf-8')
    subprocess.run(['fonttools', 'varLib.instancer', sys.argv[1], 'wght=300:700', '-o', str(tmp / 'n.ttf')], check=True)
    subprocess.run(['pyftsubset', str(tmp / 'n.ttf'), f'--text-file={tmp / "chars.txt"}', '--flavor=woff2',
                    f'--output-file={src / "fonts/noto-sans-sc.woff2"}'], check=True)
