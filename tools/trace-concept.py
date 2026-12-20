# Measure one cell of a concept sheet (design/concepts/*.png) for beast modelling.
# Usage: python3 tools/trace-concept.py IMAGE x0 y0 x1 y1 side|front HEIGHT
#   x0 y0 x1 y1  pixel box of the cell, inside its border lines
#   HEIGHT       model height of the tallest point in that cell (ground is y=0)
# side:  one line per station from the nose backwards: vertical spans (bottom..top) of the silhouette.
# front: one line per height: horizontal spans measured from the centre line.
# Needs Pillow. See .claude/skills/beast-modeling/SKILL.md.
import sys
from PIL import Image
f,x0,y0,x1,y1,mode=sys.argv[1],*map(int,sys.argv[2:6]),sys.argv[6];H=float(sys.argv[7]) if len(sys.argv)>7 else 1
im=Image.open(f).convert('RGB').crop((x0,y0,x1,y1));w,h=im.size;px=im.load();bg=px[2,2]
def fg(x,y):
    r,g,b=px[x,y];return max(r,g,b)-min(r,g,b)>52 or r+g+b<330 or (abs(r-bg[0])+abs(g-bg[1])+abs(b-bg[2])>70 and r+g+b>560 and max(r,g,b)-min(r,g,b)>25)
m=[[fg(x,y) for x in range(w)] for y in range(h)]
ys=[y for y in range(h) if sum(m[y])>2];xs=[x for x in range(w) if sum(m[y][x] for y in range(h))>2]
top,bot,l,r=ys[0],ys[-1],xs[0],xs[-1];s=H/(bot-top)
print(f'bbox px {l},{top} {r},{bot}  scale {s:.4f}/px  length {(r-l)*s:.2f}')
if mode=='side':
    print(' z(from nose)  top   bottom  spans')
    for i in range(0,25):
        x=l+round((r-l)*i/24);col=[y for y in range(h) if m[y][x]]
        if not col:continue
        runs=[];a=col[0];p=a
        for y in col[1:]+[None]:
            if y is None or y>p+2:runs.append((a,p));a=y
            p=y
        print(f' {(x-l)*s:5.2f}  '+'  '.join(f'{(bot-b)*s:.2f}..{(bot-a)*s:.2f}' for a,b in runs))
else:
    c=(l+r)/2;print(' y     halfwidth spans (x from centre)')
    for i in range(0,21):
        y=top+round((bot-top)*i/20);row=[x for x in range(w) if m[y][x]]
        if not row:continue
        runs=[];a=row[0];p=a
        for x in row[1:]+[None]:
            if x is None or x>p+2:runs.append((a,p));a=x
            p=x
        print(f' {(bot-y)*s:5.2f}  '+'  '.join(f'{(a-c)*s:+.2f}..{(b-c)*s:+.2f}' for a,b in runs))
