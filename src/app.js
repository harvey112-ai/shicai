"use strict";
const $=id=>document.getElementById(id), DAYS=["週日","週一","週二","週三","週四","週五","週六"];
const KINDS={飯:"飯食",麵:"麵食",鍋:"火鍋",異:"異國",合:"合菜",早:"早午餐",甜:"甜點"}, SWEET="甜", LUCKY=1/15;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem("shicai-"+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("shicai-"+k,JSON.stringify(v))}catch{}}};
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches, wide=matchMedia("(min-width: 860px)"), night=()=>document.body.dataset.sky==="night";
const buzz=t=>{try{navigator.vibrate?.(t)}catch{}}, rnd=a=>a[Math.floor(Math.random()*a.length)];
let tt; function say(t){ $("say").textContent=t; clearTimeout(tt); tt=setTimeout(()=>$("say").textContent="",3200); }

const ico=(k,c="")=>`<svg class="fi ${c}" viewBox="0 0 48 48" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- 營業時間（一律用台灣時間） ---------- */
const hm=m=>String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(m%60).padStart(2,"0"), tw=(at=Date.now())=>new Date(at+288e5);
const ranges=t=>[...String(t||"").matchAll(/(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})/g)].map(r=>{const a=+r[1]*60+ +r[2];let b=+r[3]*60+ +r[4];if(b<=a)b+=1440;return[a,b]}).sort((x,y)=>x[0]-y[0]);
function status(s,at=Date.now()){
  const t=tw(at),d=t.getUTCDay(),m=t.getUTCHours()*60+t.getUTCMinutes();
  if(!s.week.some(Boolean)) return {open:false,none:true,text:"營業時間未確認",brief:"時間未定",orb:["時間","未定"]};
  const today=ranges(s.week[d]), on=[...ranges(s.week[(d+6)%7]).map(r=>[r[0]-1440,r[1]-1440]),...today].find(r=>m>=r[0]&&m<r[1]);
  if(on){const left=on[1]-m;return left<=30?{open:true,soon:true,text:`快打烊，剩 ${left} 分鐘`,brief:"快打烊",orb:["開到",hm(on[1])],left}:{open:true,text:`營業到 ${hm(on[1])}`,brief:`到 ${hm(on[1])}`,orb:["開到",hm(on[1])],left}}
  const next=today.find(r=>r[0]>m); if(next) return {open:false,text:`${today[0][0]<m?"休息中，":""}${hm(next[0])} 開`,brief:`${hm(next[0])} 開`,orb:[hm(next[0]),"才開"]};
  for(let i=1;i<8;i++){const r=ranges(s.week[(d+i)%7])[0]; if(r){const w=i===1?"明天":DAYS[(d+i)%7];return {open:false,text:`${today.length?"今天打烊了":"今天公休"}，${w} ${hm(r[0])} 開`,brief:`${w} ${hm(r[0])}`,orb:[w,hm(r[0])]}}}
  return {open:false,text:"暫停營業",brief:"暫停",orb:["暫停","營業"]};
}

/* ---------- 狀態 ---------- */
const shops=SHOPS, byId=new Map(shops.map(s=>[s.id,s])), ST=new Map(GEO.st.map(([n,y,x])=>[n,[y,x]]));
const meters=(a,b)=>Math.hypot((a[0]-b[0])*110900,(a[1]-b[1])*100900), far=d=>d<950?`${Math.max(50,Math.round(d/50)*50)} 公尺`:`${(d/1000).toFixed(1)} 公里`;
for(const s of shops){ let b=[1e9]; for(const [n,p] of ST){const d=meters([s.lat,s.lng],p); if(d<b[0]) b=[d,n]} s.sta=b[1]; s.staD=b[0]*1.2; s.dist=(s.addr.match(/市(.{1,3}?區)/)||[])[1]||""; }
let diet={egg:true,milk:true,five:false,unsure:true,mix:true,...store.get("diet",{})}, where=store.get("where","any"), sta=store.get("sta",null), kinds=new Set(), me=null, meAt=0;
if(!ST.has(sta)){ sta=null; if(where==="sta") where="any"; }
const price=s=>s.hi?`約 ${s.lo?Math.round((s.lo+s.hi)/200)*100:150} 元`:"";
/* 吃法：查得到就照查到的，查不到就看「還沒問過的店」要不要抽。has：1 有、0 沒有、undefined 還不知道 */
const has=(s,k)=>s[k]??(s.veg==="純素"&&k!=="five"?0:undefined);
function eats(s){ if(s.veg==="葷素"&&!diet.mix) return false; for(const k of ["egg","milk","five"]) if(!diet[k]){ const v=has(s,k); if(v===1||(v===undefined&&!diet.unsure)) return false; } return true; }
const NAME={egg:"蛋",milk:"奶",five:"五辛"};
function askText(s){ const q=["egg","milk","five"].filter(k=>!diet[k]&&has(s,k)===undefined).map(k=>NAME[k]); return [s.vt,q.length?`有沒有${q.join("、")}，請先問店家`:""].filter(Boolean).join("；")||(s.veg==="葷素"?"點餐記得說吃素":""); }
/* 卡片上的章：最多三個，查不到的才寫「先問」 */
function stamps(s){ const o=[], st=status(s); if(st.soon) o.push("!快打烊"); if(s.veg==="葷素") o.push("葷素都有"); if(s.veg==="純素") o.push("純素"); (s.vs||[]).forEach(t=>o.push(t));
  const q=["egg","milk"].filter(k=>!diet[k]&&has(s,k)===undefined).map(k=>NAME[k]).join(""); if(q) o.push("先問"+q); if(!diet.five&&has(s,"five")===undefined) o.push("先問五辛"); return o.slice(0,3); }
const origin=()=>where==="near"?me:where==="sta"&&sta?ST.get(sta):null;
const kindOk=(s,k=kinds)=>k.size?k.has(s.k):s.k!==SWEET, base=()=>shops.filter(eats);
/* 先找附近有開的；不夠就一圈一圈放寬，再不夠才放寬種類，最後才抽沒開的 */
function pool(skip=[]){
  const o=origin(), R=o?(where==="near"?[1500,3000,6000,10000,1/0]:[1000,2000,4000,8000,1/0]):[1/0], all=base().filter(s=>!skip.includes(s.id));
  const pickIn=(l,k)=>{ const c=l.filter(s=>kindOk(s,k)), inR=r=>c.filter(s=>!o||meters(o,[s.lat,s.lng])<=r);
    for(const need of [3,1]) for(const r of R.slice(0,o?-1:1)){ const p=inR(r); if(p.length>=need) return {p,r}; } return c.length?{p:c,r:1/0}:null; };
  const openL=all.filter(s=>status(s).open), any=new Set();
  let g=pickIn(openL,kinds); if(g) return {...g,first:R[0],open:true};
  if(kinds.size&&(g=pickIn(openL,any))) return {...g,first:R[0],open:true,loose:true};
  g=pickIn(all,kinds)||pickIn(all,any); return g?{...g,first:R[0],open:false}:null;
}
function why(g){ const n=where==="sta"?sta+"站":"附近";
  if(!g.open) return skipAll?"有開的都抽過了，這家現在沒開":"現在都打烊了，先抽一家改天去";
  if(g.loose) return `${[...kinds].map(k=>KINDS[k]).join("、")}現在都沒開，換別的種類`;
  if(g.r>g.first) return g.r===1/0?`${n}現在沒店開，放寬到整個雙北`:`${n}店不多，放寬到 ${g.r/1000} 公里`; return ""; }
let skipAll=false;

/* ---------- 地圖 ---------- */
const TOWN=L.latLngBounds([24.925,121.40],[25.215,121.665]);
const map=L.map("map",{zoomControl:false,maxZoom:17,minZoom:10.5,zoomSnap:.25,maxBounds:TOWN.pad(.25),maxBoundsViscosity:.8,renderer:L.svg({padding:.6})}).setView([25.055,121.535],12);
map.attributionControl.setPosition("topleft").setPrefix(false).addAttribution('<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>、<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>');
for(const [n,z] of [["street",205],["mt",210],["riv",220],["names",420]]){ const p=map.createPane(n); p.style.zIndex=z; p.style.pointerEvents="none"; }
for(const m of MTS){ const svg=document.createElementNS("http://www.w3.org/2000/svg","svg"); svg.setAttribute("viewBox",`0 0 ${m.w} ${m.h}`); svg.setAttribute("preserveAspectRatio","none"); svg.setAttribute("class","mt"); svg.innerHTML=m.svg; L.svgOverlay(svg,m.b,{pane:"mt",interactive:false}).addTo(map); }
const rr=L.svg({pane:"riv",padding:.6}), rivers=[], WID={淡水河:430,新店溪:190,景美溪:45,基隆河:150,大漢溪:250};
for(const [n,l] of GEO.riv) for(const k of [1.45,1,.55]) rivers.push([L.polyline(curve(l),{renderer:rr,interactive:false,className:"riv",smoothFactor:.6,lineCap:"round",lineJoin:"round"}).addTo(map),WID[n]*k,k]);
const roads=L.layerGroup(GEO.rd.flatMap(([n,ls])=>ls.map(l=>L.polyline(l,{interactive:false,className:"road",weight:1.4,smoothFactor:.5}))));
const street=STREET.layer().addTo(map); let detail=false; street.on("load",()=>{ detail=street._tiles&&Object.values(street._tiles).some(t=>t.ok); draw(); }).on("tileload",e=>{ const t=Object.values(street._tiles).find(t=>t.el===e.tile); if(t) t.ok=true; });
const metro=GEO.ln.map(([n,c,l])=>L.polyline(curve(l.map(x=>ST.get(x))),{interactive:false,className:"mrt",weight:1.6,smoothFactor:.5}).addTo(map));
const dots=new Map(); for(const [n,p] of ST) if(GEO.ln.some(l=>l[2].includes(n))) dots.set(n,L.circleMarker(p,{interactive:false,className:"sta",radius:2.2,weight:1.2,fillOpacity:1}).addTo(map));
function curve(p){ const o=[]; for(let i=0;i<p.length-1;i++){ const a=p[Math.max(i-1,0)],b=p[i],c=p[i+1],d=p[Math.min(i+2,p.length-1)]; for(let j=0;j<6;j++){ const t=j/6,h=k=>.5*(2*b[k]+(c[k]-a[k])*t*.7+0) ; const m=k=>{const u=(c[k]-a[k])*.35,v=(d[k]-b[k])*.35,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*u+(-2*t3+3*t2)*c[k]+(t3-t2)*v}; o.push([m(0),m(1)]); } } o.push(p.at(-1)); return o; }
const pins=L.layerGroup().addTo(map), names=L.layerGroup().addTo(map), ring=L.layerGroup().addTo(map), spin=new Map(shops.map((s,i)=>[s.id,((i*37)%11-5)]));
let current=null;
const div=(html,o)=>L.divIcon({className:"",iconSize:[0,0],html,...o});
function shown(){ return shops.filter(s=>eats(s)||s===current); }
function draw(){
  const z=map.getZoom(), mpp=156543*Math.cos(25.05*Math.PI/180)/2**z, S=z<11.6?18.5:z<12.4?21:z<13.4?25:30;
  for(const [p,w,k] of rivers) p.setStyle({weight:Math.max(w/mpp,(w>400?9:w>140?5:2.4)*(k>1?1.5:k))});
  metro.forEach(p=>p.setStyle({weight:z<12.5?1.6:2.4})); dots.forEach((d,n)=>d.setRadius(where==="sta"&&n===sta?6:z<12.5?2.1:3.6));
  dots.forEach((d,n)=>d.getElement()?.classList.toggle("on",where==="sta"&&n===sta));
  z>=12.6&&!(detail&&z>=13)?map.addLayer(roads):map.removeLayer(roads); roads.eachLayer(r=>r.setStyle({weight:z<13.6?1.3:z<15?2.6:4}));
  /* 店章：太近的互相推開 */
  pins.clearLayers(); names.clearLayers(); const far=z<13.2&&!current, group=new Map(); if(far) for(const s of shown()){ const k=s.dist.replace("區",""); group.set(k,[...group.get(k)||[],s]); }
  if(far) return regions(group,z);
  const l=shown(), P=l.map(s=>map.project([s.lat,s.lng],z)), Q=P.map(p=>p.clone()), D=S*1.1;
  for(let it=0;it<140;it++){ let hit=false; for(let i=0;i<Q.length;i++) for(let j=0;j<i;j++){ let dx=Q[i].x-Q[j].x||.1*(i-j),dy=Q[i].y-Q[j].y||.1; const d=Math.hypot(dx,dy); if(d<D){ hit=true; const k=(D-d)/2/d; Q[i].x+=dx*k;Q[i].y+=dy*k;Q[j].x-=dx*k;Q[j].y-=dy*k; } }
    if(!hit) break; Q.forEach((q,i)=>{ q.x+=(P[i].x-q.x)*.03; q.y+=(P[i].y-q.y)*.03; }); }
  const used=Q.map(q=>[q.x-S/2-1,q.y-S/2-1,q.x+S/2+1,q.y+S/2+1]), free=b=>!used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]);
  l.map((s,i)=>[s,Q[i],i]).sort((a,b)=>status(a[0]).open-status(b[0]).open).forEach(([s,q,i])=>{ let nm=""; if(z>=13.5||s===current){ const w=[...s.big].reduce((n,c)=>n+(c>"\u2e80"?15.5:8.5),0), b=[q.x+S/2+3,q.y-9,q.x+S/2+8+w,q.y+9]; if(free(b)||s===current){ used.push(b); nm=`<b style="--s:${S}px">${esc(s.big)}</b>`; } }
    const op=status(s).open; const m=L.marker(map.unproject(q,z),{keyboard:true,title:s.name,alt:s.name,zIndexOffset:s===current?5000:op?500:0,icon:L.divIcon({className:`pin${op?"":" no"}${s===current?" cur":""}`,iconSize:[0,0],html:`<i style="--s:${S}px;--r:${spin.get(s.id)}deg">${ico(s.k)}</i>${nm}`})}).addTo(pins); m.on("click",e=>{ L.DomEvent.stop(e); go(s.id); }); });
  label(z,used,free); }
function label(z,used,free){
  if(me) L.marker(me,{interactive:false,keyboard:false,zIndexOffset:900,icon:L.divIcon({className:"pin me",iconSize:[0,0],html:'<i style="--s:20px;--r:0deg"></i>'})}).addTo(pins);
  const put=(at,t,cls,w,h)=>{ const q=map.project(at,z), b=[q.x-w/2,q.y-h/2,q.x+w/2,q.y+h/2]; if(!free(b)) return false; used.push(b); L.marker(at,{pane:"names",interactive:false,keyboard:false,icon:div(`<span class="lb ${cls}">${t}</span>`)}).addTo(names); return true; };
  if(where==="sta"&&sta){ const p=ST.get(sta),q=map.project(p,z),w=sta.length*16+22; for(const [x,y] of [[0,19],[0,-19],[w/2+10,0],[-w/2-10,0],[0,44],[0,-44],[w/2+30,20],[-w/2-30,20]]) if(put(map.unproject([q.x+x,q.y+y],z),sta.replace('/世貿','')+'站','me',w,22)) break; }
  if(z>=13.4) for(const [n,p] of ST){ if(!dots.has(n)||(where==="sta"&&n===sta)) continue; const w=n.length*13.5+4, q=map.project(p,z); for(const [x,y] of [[0,15],[0,-15],[w/2+9,0],[-w/2-9,0]]) if(put(map.unproject([q.x+x,q.y+y],z),n,"",w,17)) break; }
  if(detail&&z>=14.6){ const got=new Map(), min=z>=16.2?1:z>=15.2?1.4:1.8; for(const [m,n,at,v] of STREET.names()){ if(m<min) continue; const q=map.project(at,z), o=got.get(n)||[]; if(o.length>1||o.some(p=>p.distanceTo(q)<320)) continue; const L1=n.length*(m>1.4?15:13); if(put(at,n,(v?"v":"")+(m>1.4?"":" ln"),v?16:L1,v?L1:16)) got.set(n,[...o,q]); } }
  else if(z>=13.6) for(const [n,ls] of GEO.rd) for(const g of ls){ const a=g[0],b=g.at(-1),v=Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1]),L1=n.length*15; for(const f of [.5,.3,.7,.15,.85]){ const i=Math.min(g.length-2,Math.floor(f*(g.length-1))),t=f*(g.length-1)-i; if(put([g[i][0]+(g[i+1][0]-g[i][0])*t,g[i][1]+(g[i+1][1]-g[i][1])*t],n,v?"v":"",v?16:L1,v?L1:16)) break; } }
  if(z<13.4) for(const [n,y,x] of GEO.area) if(!used.zone?.has(n)) put([y,x],n,"area",n.length*22,22);
  for(const m of MTS) if(m.n&&z<14.5) put(m.at,m.n,"mtn",18,m.n.length*17);
}
/* 遠看時一帶一個大章（晚上是一盞大燈籠），數字是現在開著的家數；只有一家的直接放那家店 */
function regions(group,z){ const G=[...group].map(([n,a])=>{ const c=[0,1].map(i=>a.reduce((t,s)=>t+(i?s.lng:s.lat),0)/a.length), on=a.filter(s=>status(s).open).length, one=a.length===1; return {n,a,on,one,p:map.project(c,z),S:one?28:49+Math.min(10,a.length)}; }), Q=G.map(g=>g.p.clone());
  for(let it=0;it<160;it++){ let hit=false; for(let i=0;i<Q.length;i++) for(let j=0;j<i;j++){ const dx=Q[i].x-Q[j].x||.1, dy=Q[i].y-Q[j].y||.1, d=Math.hypot(dx,dy), D=(G[i].S+G[j].S)/2+7; if(d<D){ hit=true; const k=(D-d)/2/d; Q[i].x+=dx*k;Q[i].y+=dy*k;Q[j].x-=dx*k;Q[j].y-=dy*k; } } if(!hit) break; }
  const used=Q.map((q,i)=>[q.x-G[i].S/2-2,q.y-G[i].S/2-2,q.x+G[i].S/2+2,q.y+G[i].S/2+2]), free=b=>!used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]); used.zone=new Set(group.keys());
  G.forEach((g,i)=>{ const s=g.a[0], t=g.one?s.name:`${g.n}，${g.a.length} 家，現在開 ${g.on} 家`; L.marker(map.unproject(Q[i],z),{keyboard:true,title:t,alt:t,icon:L.divIcon({className:`pin${g.on?"":" no"}${g.one?"":" zone"}`,iconSize:[0,0],html:g.one?`<i style="--s:28px;--r:${spin.get(s.id)}deg">${ico(s.k)}</i>`:`<i style="--s:${g.S}px;--r:${(i*37)%7-3}deg"><span>${g.n}</span><small>${g.on?g.on+" 家":"休息"}</small></i>`})}).addTo(pins).on("click",e=>{ L.DomEvent.stop(e); if(g.one) return go(s.id); const b=L.latLngBounds(g.a.map(s=>[s.lat,s.lng])), o=pad(), w=L.point(o.paddingTopLeft).add(o.paddingBottomRight), Z=Math.min(15.25,Math.max(13.5,map.getBoundsZoom(b,false,w.add([150,70])))), c=map.project(b.getCenter(),Z).add(L.point(o.paddingBottomRight).subtract(o.paddingTopLeft).divideBy(2)).add([10,0]); map[calm?"setView":"flyTo"](map.unproject(c,Z),Z,calm?{animate:false}:{duration:.7}); }); });
  label(z,used,free); }
map.on("zoomend",draw); map.on("moveend",()=>{ if(detail&&map.getZoom()>=14.6) draw(); }); addEventListener("resize",()=>{ map.invalidateSize(); });
const pad=()=>wide.matches?{paddingTopLeft:[110,40],paddingBottomRight:[130,110]}:{paddingTopLeft:[16,night()?84:24],paddingBottomRight:[16,$("dock").offsetHeight+14]};
function fit(anim=true,all=false){ const o=all?null:origin(); if(o){ const r=where==="near"?1700:1200, b=L.latLng(o).toBounds(r*2); map.fitBounds(b,{...pad(),animate:anim&&!calm,maxZoom:15}); } else { const l=shown(); map.fitBounds((l.length?l:shops).map(s=>[s.lat,s.lng]),{...pad(),animate:anim&&!calm,maxZoom:15}); } }
function flyTo(s){ const z=Math.max(map.getZoom(),15), top=night()?58:0, off=wide.matches?[-225,0]:[0,(innerHeight-Math.max(70,$("sheet").getBoundingClientRect().top+top))/2]; map.setView(map.unproject(map.project([s.lat,s.lng],z).add(off),z),z,{animate:!calm}); }
map.on("click",()=>{ if(view!=="home") go(""); });

/* ---------- 底座 ---------- */
$("kinds").innerHTML=Object.entries(KINDS).map(([k,n])=>`<button data-k="${k}"><i>${ico(k)}</i>${n}</button>`).join("")+`<button data-k=""><i><svg class="fi" viewBox="0 0 48 48" aria-hidden="true"><path d="M23 33V6M23 8q15 6 13 20-7 2-13 1M20 12Q9 18 10 28q6 2 10 1"/><path d="M5 33H43Q41 42 33 42H14Q7 41 5 33Z" fill="var(--g)"/></svg></i>都可以</button>`;
function sync(){
  for(const b of $("kinds").children) b.setAttribute("aria-pressed",b.dataset.k?kinds.has(b.dataset.k):!kinds.size);
  for(const b of $("where").children) b.setAttribute("aria-pressed",where===b.dataset.w); { const t=where==="sta"&&sta?sta.replace("/世貿",""):"捷運", long=t.length>5; $("wSta").textContent=long?t:t+"站"; $("wSta").style.letterSpacing=long?"-.04em":""; }
  const no=[["egg","蛋"],["milk","奶"],["five","五辛"]].filter(([k])=>!diet[k]).map(x=>x[1]); $("diet").textContent=no.length?"不吃"+no.join("、"):"蛋奶五辛都可以";
  const o=origin(), R=where==="near"?1500:1000, n=base().filter(s=>kindOk(s)&&status(s).open&&(!o||meters(o,[s.lat,s.lng])<=R)).length;
  $("cnt").textContent=n?`符合的有 ${n} 家開著`:!base().length?"沒有符合的店":o?"這裡沒店開，會放寬找":"現在都打烊了";
  ring.clearLayers(); if(o) L.circle(o,{radius:R,interactive:false,className:"ring",weight:1.5,dashArray:"3 6"}).addTo(ring);
}
$("kinds").onclick=e=>{ const b=e.target.closest("button"); if(!b) return; const k=b.dataset.k; if(!k) kinds.clear(); else kinds.has(k)?kinds.delete(k):kinds.add(k); sync(); };
$("where").onclick=e=>{ const w=e.target.closest("button")?.dataset.w; if(!w) return; if(w==="sta") return go("捷運站"); if(w==="near") return locate(true); where=w; store.set("where",w); sync(); draw(); fit(); };
$("diet").onclick=()=>go("吃法");
function locate(use){ if(!navigator.geolocation) return say("這支手機沒有開定位，選捷運站也可以"); say("正在找你在哪…");
  return new Promise(ok=>navigator.geolocation.getCurrentPosition(p=>{ const q=[p.coords.latitude,p.coords.longitude]; $("say").textContent="";
    if(meters(q,[25.05,121.53])>35000){ say("你現在離雙北有點遠，先用「都可以」"); if(where==="near"){ where="any"; sync(); draw(); } return ok(false); }
    me=q; meAt=Date.now(); if(use){ where="near"; store.set("where","near"); sync(); draw(); fit(); } else { draw(); map.setView(q,14.5,{animate:!calm}); } ok(true); },
    ()=>{ say("找不到你的位置，改選捷運站吧"); if(where==="near"){ where="any"; sync(); draw(); } ok(false); },{enableHighAccuracy:true,timeout:9000,maximumAge:120000})); }
$("cMe").onclick=()=>locate(false); $("cList").onclick=()=>go("名單"); $("home").onclick=()=>{ go(""); fit(true,true); }; $("zi").onclick=()=>map.zoomIn(.75); $("zo").onclick=()=>map.zoomOut(.75);

/* ---------- 折頁：吃法、捷運站、名單、店家 ---------- */
let view="home";
const mapsUrl=s=>"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(s.name+" "+s.addr), pageUrl=s=>"https://www.google.com/maps?cid="+s.cid;
const PAGES={
 吃法(){ const row=(k,t,s,a,b)=>`<button class="tg" data-d="${k}" aria-pressed="${diet[k]}"><span>${t}${s?`<small>${s}</small>`:""}</span><em>${diet[k]?a:b}</em></button>`;
  return ["我可以吃","設定一次就記住",row("egg","蛋","","可以","不吃")+row("milk","奶","","可以","不吃")+row("five","五辛","蔥、蒜、韭菜、蕗蕎這類","可以","不吃")+row("unsure","還沒問過的店","也一起抽，抽到會提醒你先問店家","要抽","不抽")+row("mix","葷素都有的店","店裡也賣葷食","要抽","不抽")+`<p style="margin-top:14px;font-size:16px;color:var(--soft)" id="dn"></p>`]; },
 捷運站(){ return ["選一個捷運站","只列一公里半內有店的站",GEO.ln.map(([n,c,l])=>{ const x=l.map(t=>[t,shops.filter(s=>eats(s)&&meters(ST.get(t),[s.lat,s.lng])<1500).length]).filter(t=>t[1]); return x.length?`<div class="ln" style="--c:${c}"><h3>${n}</h3><div>${x.map(([t,k])=>`<button data-s="${t}" aria-pressed="${where==="sta"&&sta===t}">${t}<small>${k} 家</small></button>`).join("")}</div></div>`:""; }).join("")]; },
 名單(){ return ["食菜名單",`${shops.length} 家，現在 ${shops.filter(s=>status(s).open).length} 家開著`,`<input id="q" type="search" placeholder="找店名、路名" aria-label="找店名、路名"><label class="chk"><input type="checkbox" id="oo">只看現在有開的</label><div id="ls"></div>`]; }
};
function listHtml(){ const q=$("q").value.trim().toLowerCase(), l=shops.filter(s=>(!$("oo").checked||status(s).open)&&(!q||(s.name+s.big+s.sub+s.addr+s.sta).toLowerCase().includes(q)));
  $("ls").innerHTML=Object.entries(KINDS).map(([k,n])=>{ const a=l.filter(s=>s.k===k).sort((x,y)=>status(y).open-status(x).open||x.hi-y.hi); return a.length?`<div class="gp"><h3>${ico(k)}${n}<small>${a.length} 家</small></h3>${a.map(s=>`<button class="row${status(s).open?"":" no"}" data-go="${s.id}"><b>${esc(s.big)}${shops.some(o=>o!==s&&o.big===s.big)?` <span>${esc(s.sub)}</span>`:""}</b><s></s><span>${esc(s.dist)}</span><small>${status(s).brief}</small></button>`).join("")}</div>`:""; }).join("")||'<p style="padding:20px 0">找不到這家，換個字試試。</p>'; }
/* 店家頁：上面是抽到的那艘船，下面三格重點、地址、時間 */
const LI={tel:'<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',up:'<path d="M12 15V3M8 7l4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',pin:'<path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',mrt:'<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.500-4M15 21l-1.500-4"/>',leaf:'<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19 14 10"/>',pic:'<rect x="3" y="5" width="18" height="14" rx="2.500"/><circle cx="8.500" cy="10" r="1.500"/><path d="m4 17 5-4 3 2.500 4-4.500 5 5"/>'}, li=k=>`<svg class="li" viewBox="0 0 24 24" aria-hidden="true">${LI[k]}</svg>`;
function banner(s){ const n=night(), st=status(s), l=luck.has(s.id), d=s.d||DEF[s.k], dim=!st.open, C=n?["#3f7093","#2c587b","#5f97b5",dim?"#8fa3b4":"#ffe39a",dim?"#1c2c40":"#6b1a10","#54608f"]:["#a3a79c","#7f877f","#8fa8a8",dim?"#8d8678":"#c0392b","#fff3dc","#f3e7cb"], T=(y,t)=>`<text x="268" y="${y}" font-size="${/\d/.test(t)?16:14}" text-anchor="middle" font-weight="700" fill="${C[4]}">${t}</text>`;
  return `<svg viewBox="0 0 366 180" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><rect width="366" height="180" fill="${C[5]}"/><path d="M0 104C40 84 60 60 100 58S150 100 190 94 250 44 290 44 340 72 366 66V180H0Z" fill="${C[0]}" opacity=".5"/><g class="orb" style="--y:0px"><circle cx="268" cy="36" r="27" fill="${C[3]}"/>${T(33,st.orb[0])}${T(50,st.orb[1])}</g><path d="M0 136C50 112 90 120 130 126S210 98 260 106 330 120 366 112V180H0Z" fill="${C[1]}" opacity="${n?.6:.5}"/><path d="M0 150Q90 142 183 150T366 150V180H0Z" fill="${C[2]}"/><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"><path d="M26 163q9-5 18 0t18 0M84 172q9-5 18 0t18 0M318 168q9-5 18 0t18 0"/></g><g transform="translate(226 161) scale(${l?.7:.76})"><g class="sailin"><g class="bob">${BOAT(l?"吉":s.k,d[0],d[1]||KINDS[s.k],price(s),n)}</g></g></g></svg>`; }
function shopPage(s){ const st=status(s), dn=tw().getUTCDay(), day=i=>ranges(s.week[i]).map(r=>`<span>${hm(r[0])}–${hm(r[1])}</span>`).join("<wbr>")||"公休";
  const h=Math.floor(st.left/60), m=st.left%60, now=st.open?[st.soon?"快打烊":"營業中",h?`剩 ${h} 小時${m>9?"多":""}`:`剩 ${m} 分鐘`]:st.none?["時間未定","先打電話問"]:/^\d/.test(st.brief)?["還沒開",st.brief]:[/公休/.test(st.text)?"今天公休":"打烊了",st.brief];
  const q=["egg","milk","five"].filter(k=>!diet[k]&&has(s,k)===undefined).map(k=>NAME[k]).join(""), veg=[s.veg==="葷素"?"葷素都有":s.veg,s.vs?s.vs[0]:q?"先問"+q:s.veg==="葷素"?"記得說吃素":"整間都是素"], tile=(k,t,c="")=>`<div class="${c}">${k}<b>${esc(t[0])}</b><small>${esc(t[1])}</small></div>`;
  return [`<span style="font-size:${size(s.big,196,39).toFixed(1)}px">${esc(s.big)}</span>`+(s.sub?`<small>${esc(s.sub)}</small>`:""),null,`<p class="memo">${esc(s.note)}</p><div class="tri">${tile(li("clock"),now,st.soon?"hot":st.open?"ok":"")}${tile(li("mrt"),[s.sta,far(s.staD)])}${tile(li("leaf"),veg)}</div>
  <div class="ln2">${li("pin")}<p>${esc(s.addr)}</p></div>${s.week.some(Boolean)?`<details class="ln2"><summary>${li("clock")}<p>今天 <b>${day(dn)}</b></p><i>整週</i></summary><ul>${[1,2,3,4,5,6,0].map(i=>`<li${i===dn?' class="td"':""}>${DAYS[i]}<p>${day(i)}</p></li>`).join("")}</ul></details>`:""}<a class="ln2" target="_blank" rel="noopener" href="${pageUrl(s)}">${li("pic")}<p>看照片和評論</p><i class="r">Google</i></a>
  <div class="acts"><a class="m" target="_blank" rel="noopener" href="${esc(mapsUrl(s))}">帶我去</a>${s.tel?`<a href="tel:${s.tel.replace(/\D/g,"")}" aria-label="打電話 ${s.tel}">${li("tel")}電話</a>`:""}<button data-share>${li("up")}分享</button></div>`]; }
function dietNote(){ const n=base().length; $("dn").textContent=n?`符合的有 ${n} 家。`:"目前沒有確認過完全符合的店，把「還沒問過的店」打開才抽得到。"; }
$("body").onclick=e=>{ const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.d){ const k=b.dataset.d; diet[k]=!diet[k]; store.set("diet",diet); $("body").innerHTML=PAGES.吃法()[2]; dietNote(); sync(); draw(); $("body").querySelector(`[data-d=${k}]`).focus(); }
  if(b.dataset.s){ sta=b.dataset.s; where="sta"; store.set("sta",sta); store.set("where","sta"); sync(); go(from==="選"?"選":""); draw(); fit(); }
  if(b.dataset.go) go(b.dataset.go);
  if("share" in b.dataset) share(current); };
$("sx").onclick=$("dim").onclick=()=>back();
async function share(s){ const url=location.href.split("#")[0]+"#"+s.id, text=`${s.name}（${status(s).text}）`; if(navigator.share&&!wide.matches) try{ return await navigator.share({title:s.name,text,url}); }catch(e){ if(e.name==="AbortError") return; } try{ await navigator.clipboard.writeText(text+"\n"+url); say("已複製連結，貼給朋友吧"); }catch{ say("複製失敗，請直接複製網址"); } }

/* ---------- 抽 ---------- */
let round=[], won=null, seen=[], mode="", busy=0, rid=0, luck=new Set(), notes="";
const NUM=["","一","二","三"], size=(t,h,m)=>Math.min(m,h/[...t].reduce((n,c)=>n+(c>"\u2e80"?1.05:c===" "?.3:.62),0));
const lampOf=(k,off)=>`<span class="lp${off?" off":""}">${ico(k)}<u></u></span>`;
/* 卡片下半：一幅山水。帆是招牌菜，船身是價錢，太陽（月亮）寫開到幾點，越快打烊沉得越低 */
const DEF={飯:["家常","便當"],麵:["熱湯","麵食"],鍋:["暖胃","火鍋"],異:["異國","風味"],合:["合菜","好料"],早:["早午","點心"],甜:["甜湯","點心"]};
function scene(s){ const n=night(), st=status(s), l=luck.has(s.id), d=s.d||DEF[s.k], low=st.open?Math.max(0,1-st.left/150):0, y=30+low*106, dim=!st.open;
  const C=n?["#3f7093","#2c587b","#5f97b5",dim?"#8fa3b4":"#ffe39a",dim?"#1c2c40":"#6b1a10"]:["#a3a79c","#7f877f","#8fa8a8",dim?"#9a9488":"#c0392b","#fff3dc"], T=(y,t,z)=>`<text x="214" y="${y}" font-size="${z}" text-anchor="middle" font-weight="700" fill="${C[4]}">${t}</text>`;
  return `<svg class="scene" viewBox="${n?"-42 0 334 238":"0 0 250 212"}" aria-hidden="true"><path d="M-60 100C10 86 24 46 56 42S92 94 126 88 164 44 194 44 236 82 320 64V260H-60Z" fill="${C[0]}" opacity=".5"/><g class="orb" style="--y:${y.toFixed(0)}px"><circle cx="214" cy="0" r="29" fill="${C[3]}"/>${T(-3,st.orb[0],/\d/.test(st.orb[0])?16:14)}${T(15,st.orb[1],/\d/.test(st.orb[1])?17:14)}</g><path d="M-60 132C16 108 44 114 74 122S140 88 176 96 226 118 320 102V260H-60Z" fill="${C[1]}" opacity="${low>.75?.32:.55}"/><path d="M-60 152Q40 144 130 152T320 152V270H-60Z" fill="${C[2]}"/><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"><path d="M2 164q9-5 18 0t18 0M204 166q9-5 18 0t18 0M10 200q9-5 18 0t18 0M196 202q9-5 18 0t18 0"/></g><g transform="translate(106 176) scale(${l?.78:.84})"><g class="sailin"><g class="bob">${BOAT(l?"吉":s.k,d[0],d[1]||KINDS[s.k],price(s),n)}</g></g></g></svg>`; }
function cardHtml(s){ const cut=s.note.match(/^(.+?[，！？。])(.+)$/), l=luck.has(s.id);
  return `<article class="card${l?" luck":""}" role="button" tabindex="0" aria-label="${esc(`${s.name}，${price(s)}，${status(s).text}，${stamps(s).join("、")}。點開看店家`)}">${scene(s)}<div class="lamp">${lampOf(s.k)}</div>
  <div class="names"><h2 class="big" style="--b:${size(s.big,night()?240:300,night()?56:72).toFixed(1)}">${esc(s.big)}</h2>${s.sub?`<p class="sub" style="--c:${size(s.sub,night()?205:226,night()?34:39).toFixed(1)}">${esc(s.sub)}</p>`:""}<p class="tag"><span>${esc(cut?cut[1]:s.note)}</span>${cut?`<span>${esc(cut[2])}</span>`:""}</p></div><div class="marks"><div class="seal">${ico(s.k)}</div><div class="vst">${stamps(s).map(t=>t[0]==="!"?`<b class="hot">${t.slice(1)}</b>`:`<b>${esc(t)}</b>`).join("")}</div></div></article>`; }
function msg(){ const n=round.length; $("msg").textContent=mode==="trio"?"挑一張吧":luck.has(won?.id)&&mode!=="picked"?"大吉！今天手氣很好":mode==="picked"?"就決定是它了・點卡片看店家":notes||(most>1?`第${NUM[n]}張，${n<most?`還能抽${["","一","兩"][most-n]}張`:"抽完了"}・點卡片看店家`:"符合的只有這一家"); }
let most=3;
function foot(){ $("ft").hidden=busy>0; $("ft").classList.toggle("one",mode==="trio"); $("ftGo").hidden=mode==="trio"; if(won) $("ftGo").href=mapsUrl(won);
  $("again").textContent=mode==="trio"?"都不要，重新來過":mode==="picked"?"回去再挑":round.length<most?(night()?"再點一盞":"再抽一張"):most>1?NUM[most]+"張選一張":"換個條件"; msg(); }
let anims=[], fast=false; const A=(el,kf,ms,o={})=>{ if(!el) return Promise.resolve(); const a=el.animate(kf,{duration:ms,fill:"both",easing:"cubic-bezier(.3,.7,.3,1)",...o}); anims.push(a); if(fast) a.finish(); return a.finished.catch(()=>{}); };
const wait=ms=>new Promise(r=>{ if(fast) return r(); const t=setTimeout(r,ms); waits.push(()=>{clearTimeout(t);r()}); }); let waits=[];
const clean=()=>{ anims.forEach(a=>a.cancel()); anims=[]; waits=[]; };
async function start(){
  if(busy) return;
  if(where==="near"&&(!me||Date.now()-meAt>3e5)) await locate(true);
  round=[]; luck.clear(); won=null; mode=""; const g=pool(); if(!g){ say("沒有符合的店，到吃法裡放寬一點"); return go("吃法"); }
  most=Math.min(3,base().filter(s=>g.open?status(s).open:true).filter(s=>g.loose||kindOk(s)).length)||1; begin=true; go("抽"); begin=false; await roll(true);
}
async function roll(first){
  if(busy) return; skipAll=false; unlucky(); let g=pool(round); if(!g) return; if(!g.open&&round.length&&status(byId.get(round[0])).open) skipAll=true;
  let l=g.p.filter(s=>!seen.includes(s.id)); if(!l.length){ seen=[]; l=g.p; }
  const old=won, w=rnd(l); won=w; seen.push(w.id); round.push(w.id); if(Math.random()<LUCKY) luck.add(w.id); notes=why(g); mode="one"; const id=busy=++rid; fast=calm; $("trio").hidden=true; $("flip").hidden=false; foot(); $("msg").textContent="";
  await (night()?rollLamp:rollBox)(w,g.p,first,old); if(busy!==id) return; busy=0; clean(); document.querySelectorAll(".lid,.clasp").forEach(e=>e.style.visibility="hidden"); $("row9").innerHTML=""; if(calm||!$("flip").querySelector(".card")) $("flip").innerHTML=cardHtml(w)+'<div class="back"></div>'; $("flip").querySelectorAll(".lp").forEach(e=>e.style.visibility=""); foot(); if(luck.has(w.id)) celebrate(); buzz(luck.has(w.id)?[30,50,30,50,60]:30); $("flip").querySelector(".card").focus({preventScroll:true}); if(!calm) $("ft").animate([{opacity:0,transform:"translateY(14px)"},{opacity:1,transform:"none"}],{duration:260,easing:"ease-out"});
}
/* 船從左邊划進來，帆跟著升起 */
function sail(f,delay){ const b=f.querySelector(".sailin"); if(!b||fast) return; b.animate([{transform:"translateX(-290px)"},{transform:"translateX(8px)",offset:.86},{transform:"none"}],{duration:1500,delay,fill:"backwards",easing:"cubic-bezier(.22,.7,.3,1)"}); f.querySelectorAll(".sail").forEach((e,i)=>e.animate([{transform:"scaleY(.12)"},{transform:"none"}],{duration:620,delay:delay+520+i*120,fill:"backwards",easing:"cubic-bezier(.2,1.2,.4,1)"})); const o=f.querySelector(".orb"); o?.animate([{opacity:0,translate:"0 34px"},{opacity:1,translate:"0 0"}],{duration:900,delay:delay+200,fill:"backwards",easing:"ease-out"}); }
/* 首頁按下去：白天掀開盒蓋，晚上燈牌落下，裡面是選項 */
async function openBox(){
  if(busy) return; mode="set"; go("選"); const id=busy=++rid; fast=calm; const lid=$("lid"), cl=[...document.querySelectorAll(".clasp")], set=$("set"), pull=$("pull");
  if(night()){ A(set,[{transform:"translateY(-30px)",opacity:0},{transform:"none",opacity:1}],340); await A(pull,[{opacity:0},{opacity:1}],340,{delay:120}); }
  else { [lid,...cl].forEach(e=>e.style.visibility="visible"); cl.forEach((c,i)=>A(c,[{transform:"none"},{transform:"none",offset:.3},{transform:`translateX(${i?130:-130}%) rotate(${i?24:-24}deg)`,opacity:0}],420));
    await A(lid,[{transform:"none"},{transform:"rotate(-.5deg)"},{transform:"rotate(.5deg)"},{transform:"none"}],260); await A(lid,[{transform:"none"},{transform:"translateY(-26%) rotateX(24deg)",offset:.4},{transform:"translateY(-118%) rotateX(52deg)"}],640,{easing:"cubic-bezier(.5,0,.6,1)"}); }
  if(busy!==id) return; busy=0; [lid,...cl].forEach(e=>e.style.visibility="hidden"); clean();
}
/* 白天：書籤像扇子展開，自己抽一支；兩秒沒動作就自動抽。第二張以後直接再抽出一支 */
let picker=null; const U=()=>document.querySelector(".stage").offsetWidth/390;
async function rollBox(w,p,first,old){
  const f=$("flip"), box=$("row9"), u=U(), lucky=luck.has(w.id); [$("lid"),...document.querySelectorAll(".clasp")].forEach(e=>e.style.visibility="hidden");
  const pack=$("pack"); if(first){ f.innerHTML=""; A(pack,[{opacity:0},{opacity:0}],1); } else { await A(f,[{transform:"rotate(-1.1deg)"},{transform:"translate(-165%,10%) rotate(-18deg)"}],230,{easing:"ease-in"}); f.innerHTML=""; }
  const n=first?5:1, R=520, at=i=>{ const d=(i-(n-1)/2)*5, t=d*Math.PI/180; return `translate(${(R*Math.sin(t)*u).toFixed(1)}px,${(R*(1-Math.cos(t))*u).toFixed(1)}px) rotate(${d}deg)`; };
  box.innerHTML=Array.from({length:n},(_,i)=>`<button class="stk" data-i="${i}" aria-label="抽第 ${i+1} 支" style="transform:${at(i)}"></button>`).join(""); const l=[...box.children]; let k=0;
  if(first){
    l.forEach((e,i)=>A(e,[{transform:`translate(0,${470*u}px)`,opacity:0},{transform:`translate(0,${40*u}px)`,opacity:1,offset:.45},{transform:at(i)}],560,{delay:i*25})); await wait(520);
    if(!fast){ $("msg").textContent="挑一支吧"; $("msg").classList.add("ask"); k=await new Promise(res=>{ const t=setTimeout(()=>picker?.(-1),2000); picker=i=>{ clearTimeout(t); picker=null; res(i<0?Math.floor(Math.random()*n):i); }; l.forEach((e,i)=>A(e,[{transform:at(i)},{transform:at(i)+` translateY(${-9*u}px)`,offset:.5},{transform:at(i)}],420,{delay:420+i*90,easing:"ease-in-out"})); }); $("msg").textContent=""; $("msg").classList.remove("ask"); }
  }
  const s=l[k]; buzz(12); s.style.zIndex=3; if(lucky) s.classList.add("gold"); l.forEach((e,i)=>{ if(i!==k) A(e,[{transform:at(i),opacity:1},{transform:at(i)+` translateY(${420*u}px)`,opacity:0}],330,{delay:60,easing:"ease-in"}); });
  await A(s,[{transform:first?at(k):`translate(0,${470*u}px)`},{transform:at(k)+` translateY(${-64*u}px)`}],first?230:260,{easing:"cubic-bezier(.2,.9,.3,1.15)"}); if(lucky) await wait(260);
  await A(s,[{transform:at(k)+` translateY(${-64*u}px)`},{transform:`translate(0,${-20*u}px) rotate(-1.1deg) scale(${278/104},${576/380})`}],first?300:210,{easing:"cubic-bezier(.4,0,.2,1)"});
  f.innerHTML=cardHtml(w)+'<div class="back"></div>'; s.style.visibility="hidden"; if(first) A(pack,[{opacity:0},{opacity:1}],420,{delay:200}); hush(f); sail(f,first?420:260);
  await A(f,[{transform:"rotateY(180deg) rotate(1.1deg)"},{transform:"translateY(-6%) scale(1.07) rotateY(275deg)",offset:.5},{transform:"rotateY(360deg) rotate(-1.1deg)"}],first?760:520,{easing:"cubic-bezier(.35,.1,.25,1)"});
}
/* 晚上：天先暗下來，燈輪流閃；停住的那盞亮起，暖光散開，天空才變成晚霞 */
async function rollLamp(w,p,first,old){
  const f=$("flip"), box=$("row9"), veil=$("veil"); A(veil,[{opacity:0},{opacity:1}],first?300:170); if(!first) await A(f,[{opacity:1},{opacity:0}],140); f.innerHTML="";
  const n=9, at=Math.floor(Math.random()*n), ks=Array.from({length:n},(_,i)=>i===at?w.k:rnd(p).k); box.innerHTML=ks.map((k,i)=>`<span class="lp off" style="left:${22+(i%3)*28}%;top:${21+Math.floor(i/3)*21}%">${ico(k)}<u></u></span>`).join("");
  const l=[...box.children]; l.forEach((e,i)=>A(e,[{transform:"translateY(-40px)",opacity:0},{transform:"none",opacity:1}],first?240:130,{delay:i*(first?26:7)})); await wait(first?400:170);
  let prev=null; const steps=first?12:5; for(let i=0;i<=steps;i++){ let k=i===steps?at:Math.floor(Math.random()*n); if(i<steps) while(k===prev||(i===steps-1&&k===at)) k=Math.floor(Math.random()*n); if(prev!==null) l[prev].classList.add("off"); l[k].classList.remove("off"); prev=k; await wait(first?60+Math.pow(i/steps,3)*240:42+Math.pow(i/steps,3)*70); }
  buzz(12); const g=document.createElement("b"); g.className="glow"; g.style.left=l[at].style.left; g.style.top=l[at].style.top; box.prepend(g); A(g,[{transform:"scale(.12)",opacity:0},{transform:"scale(.6)",opacity:1,offset:.25},{transform:"scale(2.6)",opacity:0}],first?1150:700); A(veil,[{opacity:1},{opacity:0}],first?1000:560,{delay:first?120:40});
  await A(l[at],[{transform:"scale(1)"},{transform:"scale(1.28)"},{transform:"scale(1)"}],first?320:170); l.forEach((e,i)=>{ if(i!==at) A(e,[{opacity:1},{opacity:0}],first?260:160); });
  const a=l[at].getBoundingClientRect(); f.innerHTML=cardHtml(w)+'<div class="back"></div>'; A(f,[{opacity:1},{opacity:1}],1); hush(f); const t=f.querySelector(".lamp .lp"), b=t.getBoundingClientRect(), T=first?520:330; t.style.visibility="hidden";
  const up=A(l[at],[{transform:"none"},{transform:`translate(${b.left-a.left}px,${b.top-a.top}px)`}],T); A(f.querySelector(".names"),[{clipPath:"inset(0 0 100% 0)",opacity:.2},{clipPath:"inset(0 0 0 0)",opacity:1}],first?760:420,{delay:first?260:60}); sail(f,first?520:200); await up; t.style.visibility=""; l[at].style.visibility="hidden"; await wait(first?520:160);
}
/* 大吉：白天灑金紙，晚上放天燈，魚跳出水面 */
const hush=f=>{ const c=f.querySelector(".carp"); if(c&&!fast) c.style.opacity=0; };  /* 魚先躲著，等船停好再跳 */
function unlucky(){ document.querySelectorAll(".fx").forEach(e=>e.remove()); }
function celebrate(){ unlucky(); const cp=$("flip").querySelector(".carp"); if(cp) cp.style.opacity=""; if(calm) return; const u=U(), n=night(), box=document.createElement("div"), R=(a,b)=>a+Math.random()*(b-a); box.className="fx"; box.setAttribute("aria-hidden","true");
  if(n){ document.querySelector(".well").append(box); for(let i=0;i<9;i++){ const e=document.createElement("i"), s=R(.45,1.05), x=(i*37+R(0,18))%88+4; e.className="sky"; e.style.left=x+"%"; box.append(e); const d=R(4200,6400); e.animate([{transform:`translate(0,0) scale(${s})`,opacity:0},{opacity:1,offset:.12},{transform:`translate(${R(-14,14)*u}px,${-330*u}px) scale(${s*.86})`,offset:.5},{opacity:.95,offset:.8},{transform:`translate(${R(-34,34)*u}px,${-720*u}px) scale(${s*.6})`,opacity:0}],{duration:d,delay:i*210,fill:"both",easing:"linear"}); } }
  else { document.querySelector(".stage").append(box); const C=["#e9b949","#f7dc8a","#b3261e","#fff3c4","#d99e2b"]; for(let i=0;i<46;i++){ const e=document.createElement("i"), t=R(-Math.PI*.95,-Math.PI*.05), v=R(150,330)*u, x=Math.cos(t)*v, y=Math.sin(t)*v; e.className="bit"; e.style.background=C[i%5]; e.style.width=R(7,13)*u+"px"; e.style.height=R(7,17)*u+"px"; box.append(e); e.animate([{transform:"translate(0,0) rotate(0)",opacity:1,easing:"cubic-bezier(.1,.7,.4,1)"},{transform:`translate(${x}px,${y}px) rotateX(${R(200,600)}deg) rotate(${R(-200,200)}deg)`,opacity:1,offset:.32,easing:"cubic-bezier(.5,.1,.8,.6)"},{transform:`translate(${x*1.25+R(-30,30)*u}px,${y+R(420,640)*u}px) rotateX(${R(900,1600)}deg) rotate(${R(-500,500)}deg)`,opacity:0}],{duration:R(1900,3000),fill:"both"}); }
    const c=$("flip").querySelector(".card"); if(c){ const h=document.createElement("i"); h.className="fx shine"; c.append(h); h.animate([{transform:"translateX(-160%) skewX(-18deg)"},{transform:"translateX(320%) skewX(-18deg)"}],{duration:1100,delay:120,fill:"both",easing:"ease-in-out"}); } }
  const c=$("flip").querySelector(".carp"); c?.animate([{transform:"translate(-46px,84px) rotate(-70deg)",opacity:0},{transform:"translate(-40px,30px) rotate(-60deg)",opacity:1,offset:.14},{transform:"translate(-16px,-46px) rotate(-22deg)",offset:.5,easing:"ease-in"},{transform:"none"}],{duration:900,delay:900,fill:"backwards",easing:"ease-out"});
  setTimeout(()=>box.remove(),9000); }
function trio(){ mode="trio"; won=null; $("flip").hidden=true; $("trio").hidden=false; $("trio").innerHTML=round.map(id=>byId.get(id)).map(s=>`<button class="slip" data-id="${s.id}"><i>${ico(s.k)}</i>${luck.has(s.id)?"<em>大吉</em>":""}<span class="big" style="--b:${size(s.big,300,50).toFixed(1)}">${esc(s.big)}</span><small>${s.d?esc(s.d[0])+"<br>":""}${price(s)}<br>${status(s).brief}</small></button>`).join(""); foot();
  if(!calm) [...$("trio").children].forEach((e,i)=>e.animate([{transform:"translateY(60px) rotate(3deg)",opacity:0},{transform:"none",opacity:1}],{duration:380,delay:i*80,fill:"backwards",easing:"cubic-bezier(.2,.8,.2,1)"})); }
$("trio").onclick=e=>{ const b=e.target.closest(".slip"); if(!b) return; won=byId.get(b.dataset.id); mode="picked"; $("trio").hidden=true; $("flip").hidden=false; $("flip").innerHTML=cardHtml(won)+'<div class="back"></div>'; foot(); buzz(30); if(!calm) $("flip").animate([{opacity:0,scale:.94},{opacity:1,scale:1}],{duration:260,easing:"ease-out"}); };
$("again").onclick=()=>{ if(mode==="trio") return start(); if(mode==="picked") return trio(); if(round.length<most) return roll(false); if(most>1) return trio(); go("選"); };
$("draw").addEventListener("click",e=>{ if(e.target.closest("#pull,#again")) return; if(picker&&!e.target.closest("#shut")) return picker(+(e.target.closest(".stk")?.dataset.i??-1)); if(busy&&!e.target.closest("#shut")){ fast=true; anims.forEach(a=>{ try{a.finish()}catch{} }); waits.splice(0).forEach(f=>f()); return; } if(won&&mode!=="trio"&&e.target.closest(".card")) go(won.id); });
$("draw").addEventListener("keydown",e=>{ if(!busy&&won&&e.target.matches(".card")&&(e.key==="Enter"||e.key===" ")){ e.preventDefault(); go(won.id); } });
/* 帶我去：船往遠處開走，回來時再停回來 */
$("ftGo").addEventListener("click",()=>{ const b=$("flip").querySelector(".sailin"); if(!won||!b) return; buzz(25); if(!calm) b.animate([{transform:"none"},{transform:"translate(20px,2px) scale(.97)",offset:.15},{transform:"translate(150px,-34px) scale(.3)",opacity:.9,offset:.7},{transform:"translate(172px,-38px) scale(.2)",opacity:0,offset:.8},{transform:"translate(-290px,0)",opacity:0,offset:.81},{transform:"translate(-290px,0)",opacity:1,offset:.82},{transform:"none"}],{duration:4200,easing:"ease-in-out"}); });
$("shut").onclick=()=>go(""); $("go").onclick=openBox; $("pull").onclick=start;

/* ---------- 換頁 ---------- */
const hash=()=>{ try{ return decodeURIComponent(location.hash.slice(1)); }catch{ return ""; } };
let routed=null, from="", begin=false;
function go(h){ try{ if(h) location.hash=encodeURIComponent(h); else if(location.hash) history.pushState(null,"",location.pathname+location.search); }catch{} route(h); }  /* 預覽視窗不給改網址時，照樣能換頁 */
function back(){ if(from==="抽"&&won) return go("抽"); go(from==="選"?"選":""); }
function route(h=hash()){ routed=location.hash; const was=view; if(h==="抽"&&!round.length&&!begin) h="";
  const s=byId.get(h), page=!!PAGES[h]; if((s&&was!=="shop")||(page&&was==="選")) from=was; else if(!s&&!(page&&was===h)) from=""; current=s||null; view=s?"shop":h==="抽"||h==="選"?h:page?h:"home";
  const over=view==="抽"||view==="選"||(page&&from==="選"); $("draw").hidden=!over; $("draw").classList.toggle("setting",view!=="抽"); if(view==="選"){ $("msg").textContent=""; sync(); document.querySelectorAll(".lid,.clasp").forEach(e=>e.style.visibility="hidden"); }
  if(view!=="抽"){ unlucky(); $("msg").classList.remove("ask"); } if(view!=="抽"&&busy){ fast=true; busy=0; picker?.(-1); clean(); round=[]; won=null; $("row9").innerHTML=""; }
  const open=!!s||!!PAGES[view]; $("sheet").hidden=$("dim").hidden=!open; $("sheet").classList.toggle("shop",!!s); $("dim").classList.toggle("clear",!!s); $("ban").innerHTML=s?banner(s):"";
  if(open){ const [t,sub,html]=s?shopPage(s):PAGES[view](); $("sh").innerHTML=t+(sub?`<small>${sub}</small>`:""); $("body").innerHTML=html; $("body").scrollTop=0; if(was!==view) $("sh").focus({preventScroll:true}); if(view==="名單"){ listHtml(); $("q").oninput=$("oo").onchange=listHtml; } if(view==="吃法") dietNote(); }
  if(s&&was!=="shop"&&from!=="抽"&&!calm) sail($("ban"),60); draw(); if(s) flyTo(s); if(view==="home"&&was!=="home") sync(); }
addEventListener("hashchange",()=>{ if(location.hash!==routed) route(); }); addEventListener("popstate",()=>{ if(location.hash!==routed) route(); });
addEventListener("keydown",e=>{ if(e.key==="Escape"&&view!=="home") view==="抽"||view==="選"?go(""):back(); });

/* ---------- 白天錦盒、晚上點燈：照日出日落自動換 ---------- */
function sun(now){ const r=Math.PI/180,lw=-121.53,lat=25.05*r,n=Math.round(now/864e5+2440587.5-2451545.0009-lw/360),js=2451545.0009+lw/360+n,m=(357.5291+.98560028*(js-2451545))*r,l=m+(1.9148*Math.sin(m)+.02*Math.sin(2*m)+282.9372)*r,noon=js+.0053*Math.sin(m)-.0069*Math.sin(2*l),d=Math.asin(Math.sin(l)*Math.sin(23.44*r)),w=Math.acos((Math.sin(-.833*r)-Math.sin(lat)*Math.sin(d))/(Math.cos(lat)*Math.cos(d)))/r/360,ms=j=>(j-2440587.5)*864e5; return [ms(noon-w),ms(noon+w)]; }
let mine=""; const real=()=>{ const n=Date.now(),[a,b]=sun(n); return n<a||n>=b?"night":"day"; };
function setSky(){ const s=mine||real(); if(document.body.dataset.sky!==s||!$("cSky").innerHTML){ document.body.dataset.sky=s; document.querySelector("meta[name=theme-color]").content=s==="night"?"#5a1a13":"#eee0c4"; $("cSky").innerHTML=s==="night"?'<svg viewBox="0 0 28 28"><path d="M22.500 17.200A9.500 9.500 0 1 1 11.800 4.500a7.500 7.500 0 0 0 10.700 12.700z"/></svg>':'<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="5.500"/><path d="M14 2.500v3M14 22.500v3M2.500 14h3M22.500 14h3M5.900 5.900 8 8M20 20l2.100 2.100M22.100 5.900 20 8M8 20l-2.100 2.100"/></svg>'; $("cSky").setAttribute("aria-label",s==="night"?"換成白天的錦盒":"換成晚上的燈籠"); if(view==="抽"&&!busy&&won&&mode!=="trio") $("flip").innerHTML=cardHtml(won)+'<div class="back"></div>'; if(view==="shop") $("ban").innerHTML=banner(current); street.remove().addTo(map); } }
$("cSky").onclick=()=>{ const n=night()?"day":"night", t=()=>{ mine=n===real()?"":n; setSky(); }; !calm&&document.startViewTransition?document.startViewTransition(t):t(); };

setSky(); sync(); fit(false); draw(); route(); if(where==="near"){ where="any"; sync(); locate(true); }
let sig=""; setInterval(()=>{ if(document.hidden) return; setSky(); const g=shops.map(s=>status(s).brief).join(); if(g!==sig){ sig=g; sync(); if(view==="home") draw(); } if(view==="shop"&&!$("body").querySelector("details[open]")){ const y=$("body").scrollTop; $("ban").innerHTML=banner(current); $("body").innerHTML=shopPage(current)[2]; $("body").scrollTop=y; } },60000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden){ setSky(); sync(); } });
/* 網站有新版就自己換：打開時、離開一分鐘以上再回來時各問一次，正在抽的人不打擾 */
let leftAt=0; function freshen(){ if(document.hidden||location.protocol!=="https:"||!/github\.io$/.test(location.hostname)) return; fetch(location.pathname,{method:"HEAD",cache:"no-cache"}).then(r=>{ const t=Date.parse(r.headers.get("last-modified")||""); if(!r.ok||!(t-Date.parse(document.lastModified)>2000)||view!=="home"||busy) return; let d; try{ d=sessionStorage.getItem("shicai-ver"); sessionStorage.setItem("shicai-ver",t); }catch{ return; } if(d!==String(t)) location.reload(); }).catch(()=>{}); }
freshen(); document.addEventListener("visibilitychange",()=>{ if(document.hidden) leftAt=Date.now(); else if(Date.now()-leftAt>6e4) freshen(); });
