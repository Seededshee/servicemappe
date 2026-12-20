# Schrift-Teilmenge für ja/zh: nur die Zeichen der Anleitung, als TrueType (kleines PDF, echte Fettschrift)
import re, sys, os, subprocess
ROOT = os.path.dirname(os.path.abspath(__file__))
IDX = {'ja': 0, 'zh': 3}
for lg in sys.argv[1:]:
    h = open(ROOT + '/out_%s.html' % lg, encoding='utf-8').read()
    h = re.sub(r'data:[^"]+', '', h); h = re.sub(r'<style>.*?</style>', '', h, flags=re.S); h = re.sub(r'<[^>]+>', ' ', h)
    import html as H; h = H.unescape(h)
    ch = ''.join(sorted(set(c for c in h if ord(c) > 0x2000))) + '・、。「」（）：？！ー〜'
    open('/tmp/cjk_%s.txt' % lg, 'w', encoding='utf-8').write(ch)
    for w, f in (('Regular', 'NotoSansCJK-Regular.ttc'), ('Bold', 'NotoSansCJK-Bold.ttc')):
        subprocess.run(['python3', ROOT + '/otf2ttf.py', '/usr/share/fonts/opentype/noto/' + f, ROOT + '/fonts/CJK_%s-%s.ttf' % (lg, w), '/tmp/cjk_%s.txt' % lg, str(IDX[lg])], check=True)
    print(lg, len(ch), 'Zeichen')
