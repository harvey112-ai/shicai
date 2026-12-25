import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import json,random,math,sys,base64,io,re,urllib.parse
from geo import *
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
import glob
SH=json.load(open('shops.json',encoding='utf8'))
ll=lambda y,x:[round(24.9+y/1e4,4),round(121.4+x/1e4,4)]
st=[]
for s in ST.split(';'):
    n,y,x=s.rsplit(' ',2); st.append([n,*ll(int(y),int(x))])
riv=[[n,[ll(*map(int,p.split())) for p in l.split(';')]] for n,ls in RIV.items() for l in ls]
rd=[]
for r in RD.split(' | '):
    n,rest=r.split(' ',1); rd.append([n,[[ll(*map(int,p.split())) for p in g.split(',')] for g in rest.split('/')]])
AREA=[['北投',25.125,121.485],['士林',25.105,121.545],['內湖',25.083,121.592],['南港',25.036,121.608],['文山',24.985,121.565],['萬華',25.028,121.493],['板橋',25.012,121.452],['中和',24.996,121.476],['永和',25.008,121.516],['三重',25.075,121.488],['蘆洲',25.092,121.470],['新莊',25.04,121.445],['新店',24.962,121.55],['淡水',25.175,121.45],['土城',24.978,121.44],['樹林',24.985,121.415]]
geo=dict(st=st,ln=[[a,b,c.split()] for a,b,c in LN],riv=riv,rd=rd,area=AREA)
def ridge(w,h,n,seed,lo,hi,full=0):
    r=random.Random(seed); P=[(w*i/n, h*(1-(lo+(hi-lo)*(r.random()*.7+.3*(math.sin(i*1.9+seed)+1)/2)*(1 if full else math.sin(math.pi*min(1,max(0,(i+.35)/(n+.7))))**.6)))) if full or 0<i<n else (w*i/n,h) for i in range(n+1)]
    d=f'M0 {h}L{P[0][0]:.0f} {P[0][1]:.0f}'
    for a,b in zip(P,P[1:]):
        m=(a[0]+b[0])/2; d+=f'C{m:.0f} {a[1]:.0f} {m:.0f} {b[1]:.0f} {b[0]:.0f} {b[1]:.0f}'
    return d+f'L{w} {h}Z'
gid=0
def mt(w,h,layers,full=0):
    global gid; o=''
    for n,seed,lo,hi,a in layers:
        gid+=1; o+=f'<defs><linearGradient id="g{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity="{a}"/><stop offset=".95" stop-opacity="0"/></linearGradient></defs><path d="{ridge(w,h,n,seed,lo,hi,full)}" fill="url(#g{gid})"/>'
    return o
MTS=[dict(n='大屯山',at=[25.178,121.523],b=[[25.112,121.475],[25.232,121.665]],w=600,h=380,svg=mt(600,380,[(7,3,.35,1,.62),(9,9,.2,.7,.42)])),
 dict(n='觀音山',at=[25.139,121.427],b=[[25.09,121.36],[25.158,121.462]],w=320,h=210,svg=mt(320,210,[(4,6,.3,1,.6),(6,2,.15,.6,.35)])),
 dict(n='四獸山',at=[25.021,121.592],b=[[24.99,121.572],[25.032,121.665]],w=300,h=140,svg=mt(300,140,[(5,8,.4,1,.5),(6,4,.2,.6,.3)])),
 dict(n='五指山',at=[25.108,121.628],b=[[25.075,121.60],[25.122,121.70]],w=300,h=140,svg=mt(300,140,[(4,12,.4,1,.42)])),
 dict(n='',at=[0,0],b=[[24.88,121.38],[24.955,121.70]],w=900,h=210,svg=mt(900,210,[(10,21,.4,1,.5),(12,5,.2,.7,.35)])),
 dict(n='林口台地',at=[25.078,121.404],b=[[25.03,121.33],[25.095,121.425]],w=300,h=210,svg=mt(300,210,[(4,15,.5,.9,.32)]))]
def brocade(bg,l1,l2):
    o=' '.join(f'{30+21*math.cos(math.pi/8+i*math.pi/4):.1f},{30+21*math.sin(math.pi/8+i*math.pi/4):.1f}' for i in range(8)); pet=''.join(f'<ellipse cx="30" cy="20.5" rx="4" ry="6.5" transform="rotate({i*45} 30 30)"/>' for i in range(8))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="{bg}"/><g fill="none" stroke="{l1}" stroke-width="1.3"><polygon points="{o}"/><circle cx="30" cy="30" r="16.5" stroke-width=".7"/><path d="M0 0L14 14M60 0L46 14M0 60L14 46M60 60L46 46M30 0V9M30 51V60M0 30H9M51 30H60M-9 0L0 9L9 0M51 0L60 9L69 0M-9 60L0 51L9 60M51 60L60 51L69 60"/></g><g fill="{l2}">{pet}<circle cx="0" cy="0" r="4"/><circle cx="60" cy="0" r="4"/><circle cx="0" cy="60" r="4"/><circle cx="60" cy="60" r="4"/></g><circle cx="30" cy="30" r="3.6" fill="{l1}"/></svg>'''
uri=lambda s:'url("data:image/svg+xml,'+urllib.parse.quote(s,safe="/:=' ,;()")+'")'
grain='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><filter id="p"><feTurbulence type="fractalNoise" baseFrequency=".5 .05" numOctaves="3" seed="8" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .33 0 0 0 0 .16 0 0 0 .4 -.1"/></filter><rect width="300" height="300" filter="url(#p)"/></svg>'
wood='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260"><filter id="w"><feTurbulence type="fractalNoise" baseFrequency=".006 .22" numOctaves="4" seed="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .08 0 0 0 0 .01 0 0 0 0 0 0 0 0 1.3 -.55"/></filter><rect width="420" height="260" filter="url(#w)"/></svg>'
backp='<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" fill="none" stroke="#c9a868" stroke-width="1.6"><path d="M4 34q8-10 16 0t16 0 16 0M4 46q8-10 16 0t16 0 16 0M14 22c0-7 9-9 12-3 2 5-5 8-7 4M42 18c0-6-8-7-10-2-1 4 4 6 6 3"/></svg>'
SC='M0 0c10 -12 26 -10 28 2c1 9 -11 11 -12 3M0 0c-10 -12 -26 -10 -28 2c-1 9 11 11 12 3M36 4c8 -10 22 -8 22 2c0 7 -9 8 -10 2M-36 4c-8 -10 -22 -8 -22 2c0 7 9 8 10 2'
# 毛筆字：只留用得到的字，日文字形和台灣不同的「麵」交給楷體
page=open('page.html',encoding='utf8').read(); app=open('app.js',encoding='utf8').read()
need={c for c in ''.join(s['big']+s['sub']+s['name']+''.join(s['d']) for s in SH)+page+app if ord(c)>0x2e80}-set('麵')
fs=sorted(glob.glob('node_modules/@fontsource/yuji-boku/files/*400-normal.woff2')); tmp=[]
got=set()
for i,f in enumerate(fs):
    t=TTFont(f); c={chr(k) for k in t.getBestCmap()}&need-got
    if not c: continue
    got|=c; o=subset.Options(); o.layout_features=[]; o.name_IDs=[1,2]; o.notdef_outline=True; o.hinting=False; s=subset.Subsetter(o); s.populate(text=''.join(c)); s.subset(t); t.flavor=None
    for tb in('GSUB','GPOS','GDEF','VORG','vhea','vmtx','BASE'):
        if tb in t: del t[tb]
    p=f'/tmp/yb{i}.ttf'; t.save(p); tmp.append(p)
m=Merger().merge(tmp) if len(tmp)>1 else TTFont(tmp[0]); U=m['head'].unitsPerEm; h=m['hhea']; h.ascent,h.descent,h.lineGap=int(U*.88),-int(U*.12),0; o2=m['OS/2']; o2.sTypoAscender,o2.sTypoDescender,o2.sTypoLineGap,o2.usWinAscent,o2.usWinDescent=int(U*.88),-int(U*.12),0,int(U*.88),int(U*.12); m.flavor='woff2'; b=io.BytesIO(); m.save(b); brush=base64.b64encode(b.getvalue()).decode(); print('毛筆字',len(got),'字',len(b.getvalue())//1024,'KB；改用楷體：',''.join(sorted(c for c in {x for s in SH for x in s['big']+s['sub']+''.join(s['d'])} if c not in got and c!=' ')))
V='vendor/'
app=app.replace('__CARDMT__',mt(250,90,[(5,5,.25,.9,.4)],1))
page=page.replace('body[data-sky=night] .back{display:none}','#pack>*{position:absolute}body[data-sky=night] .back{display:none!important}')
app=open('boats.js',encoding='utf8').read().split('if(typeof module')[0]+open('icons.js',encoding='utf8').read().split('if(typeof module')[0]+open('roads.js',encoding='utf8').read()+app
sub={'LCSS':open(V+'leaflet.css').read(),'LJS':open(V+'leaflet.js').read().replace('</script','<\\/script'),'BRUSH':brush,'GRAIN':uri(grain),'WOOD':uri(wood),'BROCADE':uri(brocade('#c9962f','#8a5a14','#a3321f')),'BACK':uri(backp),'SCROLL':SC,'WELLMT':mt(334,500,[(6,3,.45,.95,.7),(7,9,.2,.62,.5)],1),'SHOPS':json.dumps(SH,ensure_ascii=False,separators=(',',':')),'GEO':json.dumps(geo,ensure_ascii=False,separators=(',',':')),'MTS':json.dumps(MTS,ensure_ascii=False,separators=(',',':')),'APP':app}
for k,v in sub.items(): page=page.replace(f'__{k}__',v)
left=re.findall(r'__[A-Z]+__',page); assert not left,left
open('../index.html','w',encoding='utf8').write(page); print(len(page)//1024,'KB')
