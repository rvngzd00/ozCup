"""Generate compact display weights with fonttools[woff] from pinned Fontsource files."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter,Options
import json

root = Path("node_modules/@fontsource-variable")
output = Path("src/fonts")
output.mkdir(exist_ok=True)
css = []
report = []
sample = "Ə ə Ğ ğ İ ı I i Ö ö Ü ü Ş ş Ç ç Добро пожаловать. Ваш кофе. Ваш момент."
for family,style in [('source-serif-4','normal'),('source-serif-4','italic'),('inter','normal')]:
    serif = family!='inter'
    source = root/family/'files'
    chars=set()
    for subset in ['latin','latin-ext','cyrillic','cyrillic-ext']:
        axes='standard' if serif else 'wght'
        filename=f"{family}-{subset}-{axes}-{style}.woff2"
        font=TTFont(source/filename)
        if serif: instantiateVariableFont(font,{'opsz':52,'wght':410 if style=='normal' else 405},inplace=True)
        allowed=set(range(32,0x250))|set(range(0x400,0x530))|set(range(0x2000,0x2100))|set(map(ord,'əƏ−↑↓←→↗◌★'))|set(range(0x300,0x370))
        codes=set(font.getBestCmap())&allowed
        if not codes: continue
        sub=Subsetter(options=Options())
        sub.populate(unicodes=codes)
        sub.subset(font)
        name=f"{family}-{subset}-{style}.woff2"
        font.save(output/name)
        rendered=set(TTFont(output/name).getBestCmap())
        chars.update(rendered)
        ranges=[]
        for c in sorted(rendered):
            if ranges and c==ranges[-1][1]+1:ranges[-1][1]=c
            else:ranges.append([c,c])
        css.append("@font-face{font-family:'"+('Source Serif 4 Variable' if serif else 'Inter Variable')+"';font-style:"+style+";font-weight:"+("400" if serif else "100 900")+";font-display:swap;src:url(./"+name+") format('woff2');unicode-range:"+",".join("U+%X-%X"%(a,b) for a,b in ranges)+"}")
    missing=sorted(set(sample+('' if serif else '₼'))-set(map(chr,chars)))
    report.append([family,style,sample,missing])
    assert not missing,missing
(output/'fonts.css').write_text('\n'.join(reversed(css)))
Path('../qa/fonts.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
