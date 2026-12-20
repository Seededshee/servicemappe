# Wandelt OTF (CFF) in TTF (glyf), damit Chrome die Schrift als TrueType einbettet statt als Type 3 (kleinere PDFs)
import sys
from fontTools.ttLib import TTFont, newTable
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools import subset as fsub

def otf_to_ttf(f, max_err=1.0):
    order = f.getGlyphOrder()
    f["loca"] = newTable("loca")
    f["glyf"] = glyf = newTable("glyf")
    glyf.glyphOrder = order; glyf.glyphs = {}
    gs = f.getGlyphSet()
    for n in order:
        pen = TTGlyphPen(gs)
        gs[n].draw(Cu2QuPen(pen, max_err, reverse_direction=True))
        glyf[n] = pen.glyph()
    for t in ("CFF ", "CFF2", "VORG"):
        if t in f: del f[t]
    glyf.compile(f)
    hmtx = f["hmtx"]
    for n in order:
        g = glyf[n]
        if hasattr(g, "xMin"):
            w, lsb = hmtx[n]; hmtx[n] = (w, g.xMin)
    f["maxp"] = maxp = newTable("maxp")
    maxp.tableVersion = 0x00010000
    maxp.maxZones = 1; maxp.maxTwilightPoints = 0; maxp.maxStorage = 0; maxp.maxFunctionDefs = 0
    maxp.maxInstructionDefs = 0; maxp.maxStackElements = 0; maxp.maxSizeOfInstructions = 0; maxp.maxComponentElements = 0
    maxp.recalc(f)
    post = f["post"]; post.formatType = 2.0; post.extraNames = []; post.mapping = {}; post.glyphOrder = order
    f.sfntVersion = "\000\001\000\000"

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    chars = sys.argv[3] if len(sys.argv) > 3 else None
    num = int(sys.argv[4]) if len(sys.argv) > 4 else 0
    f = TTFont(src, fontNumber=num)
    if chars:
        opt = fsub.Options(); opt.layout_features = ['*']; opt.name_IDs = ['*']; opt.notdef_outline = True
        s = fsub.Subsetter(opt); s.populate(text=open(chars, encoding='utf-8').read()); s.subset(f)
    otf_to_ttf(f)
    f.save(dst)
    print('ok', dst)
