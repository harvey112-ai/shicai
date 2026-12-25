/* 放大以後的街道：開地圖時才向 OpenFreeMap 拿 OpenStreetMap 的路網，用自己的顏色畫。拿不到就留著內建的主要道路 */
const STREET=(()=>{
  const td=new TextDecoder(), tiles=new Map(), ready=[]; let url=null;
  function read(b,p,e,f){ const v=()=>{ let r=0,m=1,c; do{ c=b[p++]; r+=(c&127)*m; m*=128; }while(c>127); return r; }; while(p<e){ const t=v(), w=t&7; if(w===2){ const n=v(); f(t>>>3,p,p+n); p+=n; } else if(w===0) f(t>>>3,v()); else p+=w===1?8:4; } }
  function packed(b,p,e){ const o=[]; while(p<e){ let r=0,m=1,c; do{ c=b[p++]; r+=(c&127)*m; m*=128; }while(c>127); o.push(r); } return o; }
  function lines(g){ const o=[]; let x=0,y=0,l; const zz=n=>n%2?-(n+1)/2:n/2; for(let i=0;i<g.length;){ const c=g[i]&7; let n=g[i++]>>>3; if(c===7) continue; while(n--){ x+=zz(g[i++]); y+=zz(g[i++]); if(c===1) o.push(l=[]); l.push(x,y); } } return o; }
  function parse(b){ const out={road:[],name:[],park:[]}; read(b,0,b.length,(f,p,e)=>{ if(f!==3) return; let n="",K=[],V=[],F=[],ext=4096;
    read(b,p,e,(f,p,e)=>{ if(f===1) n=td.decode(b.subarray(p,e)); else if(f===2) F.push([p,e]); else if(f===3) K.push(td.decode(b.subarray(p,e))); else if(f===4){ let v=null; read(b,p,e,(f,p,e)=>{ v=f===1?td.decode(b.subarray(p,e)):p; }); V.push(v); } else if(f===5) ext=p; });
    const to=n==="transportation"?"road":n==="transportation_name"?"name":n==="park"||n==="landcover"?"park":""; if(!to) return;
    for(const [p,e] of F){ let t=[],g=[],ty=0; read(b,p,e,(f,p,e)=>{ if(f===2) t=packed(b,p,e); else if(f===3) ty=p; else if(f===4) g=packed(b,p,e); }); const a={}; for(let i=0;i<t.length;i+=2) a[K[t[i]]]=V[t[i+1]]; out[to].push({a,ty,l:lines(g).map(l=>l.map(v=>v/ext))}); } }); return out; }
  const get=(z,x,y)=>{ const k=[z,x,y].join("/"); if(!tiles.has(k)) tiles.set(k,(async()=>{ url??=fetch("https://tiles.openfreemap.org/planet").then(r=>r.json()).then(j=>j.tiles[0]); const r=await fetch((await url).replace("{z}",z).replace("{x}",x).replace("{y}",y)); if(!r.ok) throw 0; const d=parse(new Uint8Array(await r.arrayBuffer())); d.z=z; d.x=x; d.y=y; ready.push(d); return d; })().catch(e=>{ tiles.delete(k); url=null; throw e; })); return tiles.get(k); };
  const src=z=>z>=16?14:13, BIG={motorway:2.3,trunk:2.3,primary:2.3,secondary:1.8,tertiary:1.4,minor:1,service:.6}, SKIP=a=>!BIG[a.class]||a.service==="parking_aisle"||a.service==="driveway"||a.brunnel==="tunnel"||a.ramp===1&&a.class==="motorway";
  const Layer=L.GridLayer.extend({createTile(c,done){ const S=256, r=Math.min(2,devicePixelRatio||1), cv=document.createElement("canvas"); cv.width=cv.height=S*r; cv.style.width=cv.style.height=S+"px";
    const z=Math.min(src(c.z),c.z), g=cv.getContext("2d"), paint=d=>{ const css=getComputedStyle(document.body), k=2**(c.z-d.z), px=d.x, py=d.y, W=S*k, X=(px-c.x/k)*W, Y=(py-c.y/k)*W; g.setTransform(r,0,0,r,0,0); g.clearRect(0,0,S,S); g.lineCap=g.lineJoin="round";
      const path=ls=>{ g.beginPath(); for(const l of ls) for(let i=0;i<l.length;i+=2) g[i?"lineTo":"moveTo"](X+l[i]*W,Y+l[i+1]*W); };
      g.fillStyle=css.getPropertyValue("--park"); for(const f of d.park) if(f.ty===3&&(f.a.subclass==="park")){ path(f.l); g.fill("evenodd"); }
      const u=c.z>=17?3.6:c.z===16?2.3:c.z===15?1.35:.9; for(const m of [.6,1,1.4,1.8,2.3]){ if(m<1&&c.z<16) continue; g.strokeStyle=css.getPropertyValue(m<=1?"--lane":"--street"); g.lineWidth=Math.max(m<=1?.7:1.1,m*u); path(d.road.filter(f=>f.ty===2&&!SKIP(f.a)&&BIG[f.a.class]===m).flatMap(f=>f.l)); g.stroke(); }
      }, par=z=>[z,Math.floor(c.x/2**(c.z-z)),Math.floor(c.y/2**(c.z-z))];
      /* 細的那層還在路上時，先用手邊比較粗的墊著 */
      const [,qx,qy]=par(13), low=z>13&&ready.find(d=>d.z===13&&d.x===qx&&d.y===qy); if(low) paint(low); get(...par(z)).then(d=>{ paint(d); done(null,cv); },e=>done(low?null:e||1,cv)); return cv; }});
  /* 目前畫面裡的路名，大路先 */
  const names=()=>{ const z=src(Math.round(map.getZoom())), b=map.getBounds(), n=2**z, o=[]; for(const d of ready){ if(d.z!==z) continue; for(const f of d.name){ const m=BIG[f.a.class], t=f.a["name:zh-Hant"]||f.a.name; if(!m||!t||!/^[\u4e00-\u9fff\d]+$/.test(t)||/匝道|高架|快速|迴轉|地下道|隧道|圓環/.test(t)||(/[巷弄]$/.test(t)&&map.getZoom()<16.6)) continue; if(f.ty===2) for(const l of f.l){ if(l.length<4) continue; const at=i=>{ const x=(d.x+l[i])/n*360-180, y=Math.PI*(1-2*(d.y+l[i+1])/n); return [Math.atan(Math.sinh(y))*180/Math.PI,x]; }, N=l.length/2, v=Math.abs(l.at(-1)-l[1])>Math.abs(l.at(-2)-l[0]); for(const f of N>3?[.5,.25,.75]:[.5]){ const i=Math.min(N-2,Math.floor(f*(N-1))), e=N===2?f:0, A=at(i*2), B=at(i*2+2), q=[A[0]+(B[0]-A[0])*e,A[1]+(B[1]-A[1])*e]; if(b.contains(q)) o.push([m,t,q,v]); } } } } return o.sort((a,b)=>b[0]-a[0]); };
  return {layer:()=>new Layer({minZoom:13,maxZoom:17,pane:"street",updateWhenZooming:false,keepBuffer:1}),names};
})();
