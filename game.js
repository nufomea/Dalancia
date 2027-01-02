// 달란시아 규칙 엔진. 화면과 분리되어 있어 node에서도 돌릴 수 있다.
const D = (() => {
const ITEMS = ['wheat','potato','sword','bow','shield','armor','horse','fish'], GOODS = ITEMS.slice(0,7); // 어류는 작은 섬의 특수 마을에서만 난다
const NAME = {wheat:'밀',potato:'감자',sword:'검',bow:'활',shield:'방패',armor:'갑옷',horse:'군마',fish:'어류'};
const CLASS = {sword:'검사',bow:'궁수',shield:'방패병',catapult:'투석기'};
const BEATS = {shield:'bow',bow:'sword',sword:'shield'};
const DIRS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const SPEC = {
  castle:{label:'성',make:10,cap:100,tax:20,base:12,max:24,guard:4,half:6},
  village:{label:'마을',make:5,cap:50,tax:10,base:6,max:12,guard:2,half:3},
  camp:{label:'부락',make:0,cap:0,tax:0,base:10,max:10,guard:10,half:10}
};
const PRICE = {road:10,bridge:20,pier:30,wagon:60,trader:15,rent:10,boat:100};
// 조절하기 쉽게 모아 둔 값. size 아래는 사용자가 아직 정하지 않은 임시 값
const TEMP = {speed:4,ride:6,isle:{tiles:10,gap:4,fish:20,hold:50,start:30,each:5},shore:3,fights:1,stack:10,campRange:2,startStock:{castle:25,village:30},startTax:4,
  harvest:{chance:.1,len:3},fire:{chance:.1,len:3,near:2},flood:{chance:.1,len:3,near:2,
  size:2},campGuard:3,catapults:3,catapultCost:20,reserve:100,detour:6,bandit:{near:2,chance:.1,hurt:.1},food:{normal:10,bad:20,good:5},levy:{village:4,castle:8},lootGold:[20,50],lootItems:10};

const K = (q,r) => q+','+r, PS = new Map(), P = k => { let a=PS.get(k); if(!a) PS.set(k,a=k.split(',').map(Number)); return a; };
const NB = new Map(), nb = k => { let a=NB.get(k); if(!a){ const [q,r]=P(k); a=DIRS.map(d=>K(q+d[0],r+d[1])); NB.set(k,a); } return a; };
const hex = (a,b) => { const [q,r]=P(a),[s,t]=P(b),x=q-s,y=r-t; return (Math.abs(x)+Math.abs(y)+Math.abs(x+y))/2; };
const edge = (a,b) => a<b ? a+'|'+b : b+'|'+a;
// 도로는 두 타일(a,b)이 맞닿은 면에 놓이고, 그 면의 양 끝에 있는 두 타일을 잇는다
const ends = e => { const [a,b]=e.split('|'), B=nb(b); return nb(a).filter(k=>B.includes(k)); };
const jumps = k => { const N=nb(k); return N.map((a,i)=>{ const b=N[(i+1)%6],[q,r]=P(a),[s,t]=P(b),[x,y]=P(k); return {e:edge(a,b),a,b,k:K(q+s-x,r+t-y)}; }); };
const sum = o => Object.values(o).reduce((a,b)=>a+b,0);
const empty = () => Object.fromEntries(ITEMS.map(i=>[i,0]));
function rnd(G){ G.seed=(G.seed+0x6D2B79F5)|0; let t=Math.imul(G.seed^G.seed>>>15,1|G.seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
const ri = (G,n) => Math.floor(rnd(G)*n), pick = (G,a) => a[ri(G,a.length)];
function shuffle(G,a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=ri(G,i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }

/* ---------- 보드 ---------- */
function grow(G,n){
  const land=new Set(['0,0']);
  const holes=()=>{ // 바깥에서 닿지 않는 빈칸
    const R=Math.max(...[...land].map(k=>hex(k,'0,0')))+1, out=new Set(), st=[K(R,0)]; out.add(st[0]);
    while(st.length) for(const m of nb(st.pop())) if(!out.has(m)&&!land.has(m)&&hex(m,'0,0')<=R){ out.add(m); st.push(m); }
    const h=new Set(); for(const k of land) for(const m of nb(k)) if(!land.has(m)&&!out.has(m)) h.add(m); return [...h];
  };
  while(land.size<n){
    const front=[...new Set([...land].flatMap(nb))].filter(k=>!land.has(k));
    const w=front.map(k=>nb(k).filter(m=>land.has(m)).length**2); let x=rnd(G)*w.reduce((a,b)=>a+b),i=0;
    while((x-=w[i])>0) i++;
    land.add(front[i]); for(const h of holes()) land.add(h);
  }
  return land.size===n ? [...land] : null;
}
const TILES=260, RIVERS=[11,11,10,10,10], MIX={mount:26}; // 메인 섬 260칸 중 평지 182, 강 52, 산 26 (7:2:1)
function build(G,land){
  const T=G.tiles={}; for(const k of land) T[k]={t:'plain'};
  const coast=land.filter(k=>nb(k).some(m=>!T[m])), wet=k=>!T[k]||T[k].t==='river';
  for(const len of RIVERS){ // 강 5줄기. 바닷가에서 시작하고 강은 한 면 이상이 땅에 닿는다
    let ok=false;
    for(let g=0;g<60&&!ok;g++){
      const k=pick(G,coast); if(T[k].t!=='plain') continue; const path=[k]; let dir=ri(G,6);
      for(let h=0;path.length<len&&h<40;h++){
        const d=(dir+[0,0,1,5][ri(G,4)])%6,[q,r]=P(path.at(-1)),m=K(q+DIRS[d][0],r+DIRS[d][1]);
        if(T[m]?.t==='plain'&&!path.includes(m)&&nb(m).filter(x=>path.includes(x)).length===1) path.push(m); else dir=ri(G,6);
      }
      if(path.length<len) continue;
      path.forEach(x=>T[x].t='river'); ok=[...new Set(path.flatMap(x=>[x,...nb(x)]))].every(x=>!T[x]||T[x].t!=='river'||!nb(x).every(wet));
      if(!ok) path.forEach(x=>T[x].t='plain');
    }
    if(!ok) return false;
  }
  let m=MIX.mount; while(m>0){ const c=pick(G,land); if(T[c].t!=='plain') continue; T[c].t='mount'; m--; const e=pick(G,nb(c)); if(m>0&&T[e]?.t==='plain'){ T[e].t='mount'; m--; } }
  const river=land.filter(k=>T[k].t==='river');
  const apart=(a,n)=>{ const o=[]; for(const k of a) if(o.length<n&&o.every(x=>hex(x,k)>=2)) o.push(k); return o; }; // 서로 2칸 이상
  // 다리는 하나만 놓아 바로 건너편 땅에 닿는 강에만 놓는다.
  // 처음에는 다리와 도로가 없다. 다리 4개 안에서 모든 땅이 이어질 수 있는 지도인지만 확인하고 걷어 낸다
  // 양쪽 땅을 잇는 칸에만 다리를 놓고, 강으로 갈라진 땅부터 잇는다
  const walk=()=>{ const id={}; let n=0; for(const k of land) if(!(k in id)&&open(G,k)){ const st=[k]; id[k]=++n; while(st.length) for(const x of nb(st.pop())) if(!(x in id)&&open(G,x)){ id[x]=n; st.push(x); } } return [id,n]; };
  for(let b=0;b<4;b++){ const [id]=walk(), C=shuffle(G,river).filter(k=>{ const N=nb(k); return !T[k].bridge&&span(G,k)&&!N.some(x=>T[x]?.bridge); });
    const k=C.find(k=>new Set(nb(k).map(x=>id[x]).filter(Boolean)).size>1)??C[0]; if(!k) return false; T[k].bridge=1; }
  if(walk()[1]>1) return false; // 모든 땅에 걸어서 닿아야 한다
  G.sites=[]; const place=(type,n,ok)=>{ for(const k of shuffle(G,land)){ if(!n) break; if(T[k].t!=='plain'||!ok(k)) continue;
    G.sites.push({id:G.sites.length,type,pos:k,owner:-1,men:Array.from({length:SPEC[type].base},()=>({})),stock:empty(),gold:SPEC[type].tax*TEMP.startTax,kinds:type==='camp'?[]:shuffle(G,GOODS).slice(0,type==='castle'?2:1)}); n--; } return !n; };
  if(!place('castle',5,k=>G.sites.every(s=>hex(s.pos,k)>=6))) return false;
  if(!place('village',10,k=>G.sites.every(s=>hex(s.pos,k)>=2))) return false;
  // 모든 품목은 만드는 곳이 메인 섬에 한 곳 이상 있어야 한다. 없는 품목은 겹치는 품목 대신 넣는다
  for(const i of GOODS){ const n=j=>G.sites.filter(s=>s.kinds.includes(j)).length; if(n(i)) continue; const s=pick(G,G.sites.filter(s=>s.kinds.some(j=>n(j)>1))), j=pick(G,s.kinds.filter(j=>n(j)>1)); s.kinds[s.kinds.indexOf(j)]=i; }
  if(!place('camp',3,k=>G.sites.every(s=>hex(s.pos,k)>=2))) return false;
  for(const s of G.sites) for(const i of s.kinds) s.stock[i]=TEMP.startStock[s.type];
  G.sites.forEach(s=>T[s.pos].site=s.id);
  const d0=dist(G,G.sites[0].pos,1e9,'walk').d; if(G.sites.some(s=>!(s.pos in d0))) return false;
  for(const k of river) delete T[k].bridge; G.topo++;
  // 가장 먼 두 성에서 시작해 왕국마다 2개, 남는 1개는 중립
  const C=G.sites.filter(s=>s.type==='castle'); let best=[-1]; for(const a of C) for(const c of C){ const h=hex(a.pos,c.pos); if(h>best[0]) best=[h,a,c]; }
  const [,A,B]=best; A.owner=0; B.owner=1; const rest=C.filter(c=>c!==A&&c!==B).sort((x,y)=>(hex(x.pos,A.pos)-hex(x.pos,B.pos))-(hex(y.pos,A.pos)-hex(y.pos,B.pos))); rest[0].owner=0; rest.at(-1).owner=1;
  // 왕국마다 가장 가까운 마을 2개를 번갈아 갖는다
  for(let i=0;i<4;i++){ const own=i%2, home=C.filter(c=>c.owner===own), far=v=>Math.min(...home.map(c=>hex(c.pos,v.pos))); G.sites.filter(s=>s.type==='village'&&s.owner<0).sort((a,b)=>far(a)-far(b))[0].owner=own; }
  const piers=apart(shuffle(G,land).filter(k=>T[k].t==='plain'&&T[k].site===undefined&&nb(k).some(x=>T[x]?.t==='river')),6); if(piers.length<6) return false; piers.forEach(k=>T[k].pier='river');
  const sea=apart(shuffle(G,coast).filter(k=>T[k].t==='plain'&&T[k].site===undefined&&!T[k].pier),6); if(sea.length<6) return false;
  sea.forEach((k,i)=>{ T[k].pier='sea'; T[k].gives=ITEMS[i]; /* 군마는 성과 마을에서만 난다 */ T[k].ratio=2+ri(G,2); });
  if(!islet(G,land)) return false;
  G.roads={};
  G.topo++;
  return true;
}
// 메인 섬에서 조금 떨어진 작은 섬. 특수 마을(어촌)과 바다 부두가 하나씩만 있다. 두 섬 둘레는 바다, 그 바깥은 깊은 바다
function islet(G,land){ const T=G.tiles, I=TEMP.isle, far=Math.max(...land.map(k=>hex(k,'0,0')))+20; let shape; do shape=grow(G,I.tiles); while(!shape);
  for(let g=0;g<30;g++){ const i=ri(G,6), a=DIRS[i], b=DIRS[(i+1)%6], f=rnd(G); let got=null;
    for(let R=far;R>2;R--){ const y=Math.round(R*f), x=R-y, dq=a[0]*x+b[0]*y, dr=a[1]*x+b[1]*y, S=shape.map(k=>{ const [q,r]=P(k); return K(q+dq,r+dr); }); let m=99; for(const k of S) for(const l of land){ const h=hex(k,l); if(h<m) m=h; } if(m===I.gap) got=S; if(m<=I.gap) break; }
    if(!got) continue; for(const k of got) T[k]={t:'plain',isle:1};
    const at=pick(G,got), edge0=got.filter(k=>k!==at&&nb(k).some(x=>!T[x])), pier=pick(G,edge0), s={id:G.sites.length,type:'village',fish:1,pos:at,owner:-1,men:Array.from({length:SPEC.village.base},()=>({})),stock:empty(),gold:SPEC.village.tax*TEMP.startTax,kinds:ITEMS.slice()};
    for(const i of GOODS) s.stock[i]=I.each; s.stock.fish=I.start; G.sites.push(s); T[at].site=s.id; Object.assign(T[pier],{pier:'sea',gives:ITEMS[ri(G,6)],ratio:2+ri(G,2)});
    let ring=[...land,...got]; for(let d=1;d<=TEMP.shore+1;d++){ const next=[]; for(const k of ring) for(const m of nb(k)) if(!T[m]){ T[m]={t:d>TEMP.shore?'deep':'sea'}; next.push(m); } ring=next; }
    return true; }
  return false; }
/* ---------- 길찾기 ---------- */
const dry=t=>!!t&&(t.t==='plain'||t.t==='mount'), water=t=>!!t&&(t.t==='river'||t.t==='sea'); // 깊은 바다는 아무도 못 들어간다
// 다리를 놓을 수 있는 강: 둘레의 땅이 둘 이상으로 나뉘어 있어, 다리 하나로 바로 건너편 땅에 닿는다
const span=(G,k)=>{ const N=nb(k).map(x=>dry(G.tiles[x])); return G.tiles[k]?.t==='river'&&N.filter((x,i)=>x&&!N[(i+5)%6]).length>1; };
const open=(G,k)=>{ const t=G.tiles[k]; return dry(t)||!!t?.bridge; };
const step=(G,a,b)=>!open(G,b)?Infinity:G.tiles[b].t==='mount'?2:1;
// 도로가 놓이는 면은 강이나 바다 타일의 면이 아니어야 하고, 양 끝 타일로 걸어갈 수 있어야 한다
const roadOk=(G,j)=>dry(G.tiles[j.a])&&dry(G.tiles[j.b])&&ends(j.e).every(k=>open(G,k));
function links(G,k){ const o=nb(k).map(m=>[m,step(G,k,m)]); for(const j of jumps(k)) if(G.roads?.[j.e]&&open(G,j.k)) o.push([j.k,1]); return o.filter(x=>x[1]<Infinity); }
const CACHE=new WeakMap(); // 걸어서 가는 최단거리는 길이 바뀔 때까지 재사용
function full(G,from){ let c=CACHE.get(G); if(!c||c.topo!==G.topo){ c={topo:G.topo,m:new Map()}; CACHE.set(G,c); } let r=c.m.get(from); if(!r) c.m.set(from,r=dist(G,from,1e8,'walk')); return r; }
// 병사와 AI 상인이 세우는 길. 다리가 없는 강은 detour칸만큼 돌아가는 것과 같다고 보고 다리를 놓아 건넌다. busy는 아군이 막은 타일
function route(G,from,busy){ if(busy) return dist(G,from,1e8,'plan',busy); let c=CACHE.get(G); if(!c||c.topo!==G.topo){ c={topo:G.topo,m:new Map()}; CACHE.set(G,c); } const key='r'+from; let r=c.m.get(key); if(!r) c.m.set(key,r=dist(G,from,1e8,'plan')); return r; }
const planned=(G,k,busy)=>{ let o=links(G,k); if(!open(G,k)) o=o.filter(x=>dry(G.tiles[x[0]])); else if(dry(G.tiles[k])) for(const m of nb(k)) if(!open(G,m)&&span(G,m)) o.push([m,1+TEMP.detour]); return busy?o.map(([m,c])=>[m,c+(busy(m)?4:0)]):o; };
// 병사의 길: 걷기와 배를 섞는다. 배에 탄 상태는 타일 앞에 ~를 붙인다. 한 턴은 24이고 걸으면 한 칸에 6(말 4), 배는 3
const tileOf=s=>s[0]==='~'?s.slice(1):s, TURN=24, pace=q=>q.h?TEMP.ride:TEMP.speed;
const stride=(G,q,a,b)=>{ const k=tileOf(b); return a[0]==='~'||b[0]==='~'?3*(b[0]!=='~'&&G.tiles[k].t==='mount'?2:1):TURN/pace(q)*(links(G,a).find(x=>x[0]===k)?.[1]??1); };
function march(G,q,busy,boats){ let c=CACHE.get(G); if(!c||c.topo!==G.topo) CACHE.set(G,c={topo:G.topo,m:new Map()}); const from=(q.boat?'~':'')+q.pos, u=TURN/pace(q), key='m'+from+'/'+u+!!boats; if(!busy&&c.m.has(key)) return c.m.get(key);
  const d={[from]:0},prev={},B=[[from]];
  for(let x=0;x<B.length;x++) for(let n=0;B[x]&&n<B[x].length;n++){ const s=B[x][n]; if(d[s]!==x) continue; const k=tileOf(s), o=[];
    if(s[0]==='~'){ for(const m of nb(k)){ const t=G.tiles[m]; if(water(t)) o.push(['~'+m,3]); else if(dry(t)) o.push([m,t.t==='mount'?6:3]); } }
    else { for(const [m,w] of planned(G,k)) o.push([m,w*u]); if(boats&&G.tiles[k].pier) for(const m of nb(k)) if(water(G.tiles[m])) o.push(['~'+m,9]); }
    for(const [m,w] of o){ const y=x+w+(busy?.(m)?4*u:0); if(y<(d[m]??Infinity)){ d[m]=y; prev[m]=s; (B[y]||(B[y]=[])).push(m); } } }
  const r={d,prev}; if(!busy) c.m.set(key,r); return r; }
function dist(G,from,max,mode,busy){ // mode boat: 강과 바다 위로만, 땅에 닿으면 내림
  const d={[from]:0},prev={},B=[[from]];
  for(let x=0;x<B.length;x++) for(let j=0;B[x]&&j<B[x].length;j++){ const k=B[x][j]; if(d[k]!==x) continue;
    if(mode==='boat'&&k!==from&&!water(G.tiles[k])) continue;
    for(const [m,c] of mode==='boat'?nb(k).filter(m=>water(G.tiles[m])||dry(G.tiles[m])&&water(G.tiles[k])).map(m=>[m,G.tiles[m].t==='mount'?2:1]):mode==='plan'?planned(G,k,busy):links(G,k)){
      const y=x+c; if(y<=max&&y<(d[m]??Infinity)){ d[m]=y; prev[m]=k; (B[y]||(B[y]=[])).push(m); } } }
  return {d,prev};
}
function way(G,a,b,r){ r=r||dist(G,a,1e9,'walk'); if(!(b in r.d)) return null; const w=[b]; while(w[0]!==a) w.unshift(r.prev[w[0]]); return w; }

/* ---------- 거래 ---------- */
const siteAt=(G,k)=>{ const i=G.tiles[k]?.site; return i===undefined?null:G.sites[i]; };
const FOOD=['wheat','potato'];
// 산불은 활, 범람은 식량의 생산을 멈추고 시세를 한 단계 올린다
const hit=(G,s,i)=>i==='bow'?!!G.fire?.sites.includes(s.id):FOOD.includes(i)&&!!G.flood?.sites.includes(s.id);
// take: 성이나 마을이 사들이는 값. 아니면 파는 값
function unit(G,s,i,n,take){ if(i==='fish') return 1; const r=n/SPEC[s.type].cap; let p=r<=.2?5:r<=.6?3:1; if(i==='horse') return {1:35,3:40,5:45}[p]; // 군마만 35, 40, 45 금화
  if(G.event&&FOOD.includes(i)) p=G.event.kind==='good'?1:take&&r>.6?3:5;
  return hit(G,s,i)?Math.min(5,p+2):p; }
// 거래하는 동안 시세는 그대로다. 첫 거래 직전의 창고로 값을 정하고, 이동하거나 턴을 마치면 새 시세가 적용된다
const quoted=(G,s)=>{ const q=G.players[G.turn]?.quote; return q?.[s.id]||s.stock; };
const fix=(p,s)=>{ (p.quote??={})[s.id]??={...s.stock}; };
// 거래할 수 있는 곳: 서 있는 성이나 마을, 배를 탔으면 강이나 바다에 맞닿은 성과 마을
const docks=(G,p)=>(p.boat&&water(G.tiles[p.pos])?nb(p.pos):[p.pos]).map(k=>siteAt(G,k)).filter(s=>s&&!s.dead&&s.type!=='camp');
const shopAt=(G,p,id)=>{ const a=docks(G,p); return id==null?a[0]:a.find(s=>s.id===id); };
const swift=p=>p.horse||p.boat?2:1, hull=p=>p.horse?1:2; // 말이나 배를 타면 이동력이 2배. 둘이 겹치지는 않는다(배에서 말을 사도 내릴 때 2배가 그대로 남는다)
const buyPrice=(G,p,s,i)=>Math.max(1,unit(G,s,i,quoted(G,s)[i])-(s.owner===10+p.id&&!s.fish?1:0));
const sellPrice=(G,s,i)=>unit(G,s,i,quoted(G,s)[i],true);
// 성과 마을은 만드는 아이템만 팔고, 만들지 않는 아이템만 사들인다
const sells=(s,i)=>s.kinds.includes(i), buys=(s,i)=>s.type!=='camp'&&i!=='fish'&&(!!s.fish||!sells(s,i)); // 어촌은 모든 품목을 사고판다. 어류는 바다 부두에서만 쓴다
const held=s=>sum(s.stock)-(s.stock.fish||0); // 어류는 따로 쌓아 창고 한도에 넣지 않는다
const label=s=>s.fish&&!s.dead?'어촌':SPEC[s.type].label;
const cap=p=>p.boat?100:10+5*p.traders+20*p.wagons;
const load=p=>sum(p.goods);
function buy(G,p,i,n,id){ const s=shopAt(G,p,id); let c=0,g=0; if(!s||s.type==='camp'||!sells(s,i)) return [0,0]; fix(p,s); while(c<n&&s.stock[i]>0&&load(p)<cap(p)){ const x=buyPrice(G,p,s,i); if(p.gold<x) break; p.gold-=x; s.gold+=x; s.stock[i]--; p.goods[i]++; c++; g+=x; } return [c,g]; }
function sell(G,p,i,n,id){ const s=shopAt(G,p,id); let c=0,g=0; if(!s||!buys(s,i)) return [0,0]; fix(p,s); while(c<n&&p.goods[i]>0&&held(s)<SPEC[s.type].cap){ const x=sellPrice(G,s,i); if(s.gold<x) break; p.gold+=x; s.gold-=x; s.stock[i]++; p.goods[i]--; c++; g+=x; } return [c,g]; }
function barter(G,p,give){ const t=G.tiles[p.pos]; if(t.pier!=='sea'||sum(give)!==t.ratio||ITEMS.some(i=>p.goods[i]<give[i])) return false; ITEMS.forEach(i=>p.goods[i]-=give[i]); p.goods[t.gives]++; return true; }
function barterAll(G,p,i){ const t=G.tiles[p.pos]; if(t.pier!=='sea'||i===t.gives||!ITEMS.includes(i)) return 0; const n=Math.floor(p.goods[i]/t.ratio); p.goods[i]-=n*t.ratio; p.goods[t.gives]+=n; return n; }

/* ---------- 상단 ---------- */
const people=p=>1+p.mercs.length+p.traders;
// 탈 말은 군마를 만드는 성과 마을에서, 창고의 군마 1필로 산다
const stable=(G,p,id)=>{ const s=shopAt(G,p,id); return !!s&&!s.dead&&sells(s,'horse')&&s.stock.horse>0; };
// 탈 말의 값은 군마의 시세와 같다. 사서 바로 타므로 짐칸이 필요 없다
const cost=(G,p,what,id)=>{ const s=shopAt(G,p,id); return what==='horse'&&s?buyPrice(G,p,s,'horse'):PRICE[what]; };
const mount=p=>{ p.horse=1; p.ap+=p.rolled&&!p.boat?p.roll:0; };
// 짐에 있는 군마를 탄다
function ride(p){ if(p.horse||p.goods.horse<1) return false; p.goods.horse--; mount(p); return true; }
function shop(G,p,what,id){ const s=shopAt(G,p,id), c=cost(G,p,what,id); if(!s||s.type==='camp'||p.gold<c) return false; fix(p,s); if(what==='horse'){ if(p.horse||!stable(G,p,id)) return false; s.stock.horse--; s.gold+=c; mount(p); } else if(what==='wagon') p.wagons++; else p.traders++; p.gold-=c; return true; }
function hireMax(G,p,id){ const s=shopAt(G,p,id); if(!s||s.type==='camp') return 0; const S=SPEC[s.type],a=Math.max(0,s.men.length-S.half);
  return a || Math.min(s.men.length,S.guard-(s.lent||0),Math.floor(s.stock.wheat/2)+Math.floor(s.stock.potato/2)); }
function hire(G,p,id){ if(hireMax(G,p,id)<1) return false; const s=shopAt(G,p,id),S=SPEC[s.type],refill=s.men.length<=S.half; s.men.sort((a,b)=>(a.c?1:0)+(a.a?1:0)+(a.h?1:0)-(b.c?1:0)-(b.a?1:0)-(b.h?1:0)); p.mercs.push(s.men.shift());
  if(refill){ const f=s.stock.wheat>1?'wheat':'potato'; s.stock[f]-=2; s.men.push({}); s.lent=(s.lent||0)+1; } return true; }
function equip(p,i){ if(!['sword','bow','shield','armor'].includes(i)||p.goods[i]<1) return false; const m=p.mercs.find(m=>i==='armor'?!m.a:!m.c); if(!m) return false; p.goods[i]--; if(i==='armor') m.a=1; else m.c=i; return true; }
function dismiss(p){ return !!p.mercs.pop(); }

/* ---------- 전투 ---------- */
// 한 칸 떨어진 곳이 보이는가. 사이의 타일이 모두 산이면 막힌다
const sight=(G,a,b)=>{ const B=nb(b); return nb(a).filter(k=>B.includes(k)).some(k=>G.tiles[k]?.t!=='mount'); };
const armed=m=>!!m.c&&m.c!=='catapult', ranged=c=>c==='bow'||c==='catapult';
// wall: b가 성이나 마을의 수비군인가. 투석기는 수비군을 병과와 상관없이 60%로, 그 밖은 10%로 쓰러뜨린다. 궁수는 20%, 유리한 검사에게는 40%
const chance=(a,b,wall)=>(a.c==='catapult'?(wall?.6:.1):armed(a)?(BEATS[a.c]===b.c?.6:.4)-(a.c==='bow'?.2:0):.2)*(b.a?.5:1);
// hero: B쪽 용병이 모두 쓰러진 뒤 공격받는 플레이어. wall: B쪽의 수비군. far: 한 칸 떨어진 싸움이라 원거리 병사만 공격하고 반격한다
function battle(G,A,B,{hero=false,wall=[],far=false}={}){
  const W=new Set(wall), can=m=>!far||ranged(m.c), order=shuffle(G,[...A.map(m=>[m,0]),...B.map(m=>[m,1])]).sort((x,y)=>armed(y[0])-armed(x[0])), side=[A,B], had=[A.length,B.length]; let slain=false;
  const die=(m,s)=>side[s].splice(side[s].indexOf(m),1);
  for(const [m,s] of order){ if(!can(m)) continue; const siege=m.c==='catapult'&&s===0;
    for(let n=0;n<(siege&&B.some(x=>W.has(x))?2:1)&&side[s].includes(m);n++){ const foe=side[1-s], guard=siege?foe.filter(x=>W.has(x)):[];
      if(!foe.length){ if(s===0&&hero&&!slain&&rnd(G)<(armed(m)?.2:.1)) slain=true; break; }
      const t=pick(G,guard.length?guard:foe); if(rnd(G)<chance(m,t,W.has(t))) die(t,1-s); else if(can(t)&&rnd(G)<chance(t,m,W.has(m))/2) die(m,s); } }
  return {lost:[had[0]-A.length,had[1]-B.length],slain};
}
function kill(G,p){ drop(G,p.pos,p.goods); p.goods=empty(); p.gold=100; p.mercs=[]; p.traders=p.wagons=0; p.horse=0; p.boat=null; p.pos=rebirth(G,p.pos,p.home); p.ap=0; p.deaths++; }
// 쓰러진 곳에서 가장 가까운 마을. 여럿이면 무작위
function rebirth(G,k,home){ const V=G.sites.filter(s=>!s.dead&&s.type==='village'); if(!V.length) return home; const m=Math.min(...V.map(s=>hex(s.pos,k))); return pick(G,V.filter(s=>hex(s.pos,k)===m)).pos; }
function drop(G,k,goods){ if(!sum(goods)) return; const o=G.piles[k]||(G.piles[k]=empty()); ITEMS.forEach(i=>o[i]+=goods[i]); }
// 플레이어의 공격: 용병이 보드에 나와 대신 싸우고, 끝나면 상단으로 돌아온다. 맞닿은 곳은 모두, 한 칸 떨어진 곳은 궁수만 싸운다
function canAttack(G,p,s){ if(!s||s.dead||s.owner===10+p.id||!s.men.length||p.boat||p.hit.includes(s.id)) return 0; const d=hex(p.pos,s.pos);
  if(p.mercs.length&&(d===0||links(G,p.pos).some(x=>x[0]===s.pos))) return 1; return p.mercs.some(m=>ranged(m.c))&&(d===1||d===2&&sight(G,p.pos,s.pos))?2:0; }
function attack(G,p,s){ const how=canAttack(G,p,s); if(!how) return null; p.hit.push(s.id); if(s.owner===0||s.owner===1) p.foe[s.owner]=1;
  if(s.type==='camp'&&how===1) for(const q of band(G,s)) s.men.push(...q.men.splice(0)); G.squads=G.squads.filter(q=>q.men.length); // 나가 있던 부락 병사도 돌아와 막는다
  const M=how===1?p.mercs.slice():p.mercs.filter(m=>ranged(m.c)), all=new Set(M), out=Object.entries(M.reduce((o,m)=>{ (o[m.c||'']??=[]).push(m); return o; },{})).map(([c,a])=>({c,n:a.length,a:a.filter(m=>m.a).length}));
  const r=battle(G,M,s.men,{wall:s.type==='camp'?[]:s.men,far:how===2&&hex(p.pos,s.pos)===2}), left=new Set(M); p.mercs=p.mercs.filter(m=>!all.has(m)||left.has(m)); return {...r,out,how,won:how===1&&!s.men.length&&p.mercs.length>0}; }
function claim(G,p,how,s=siteAt(G,p.pos)){ if(!s||s.dead||s.men.length||hex(p.pos,s.pos)>0&&!p.hit.includes(s.id)) return;
  if(s.type==='camp'){ if(how==='loot'){ const g=TEMP.lootGold[0]+ri(G,TEMP.lootGold[1]-TEMP.lootGold[0]+1),o=empty(); for(let i=0;i<TEMP.lootItems;i++) o[pick(G,GOODS)]++; p.gold+=g; drop(G,p.pos,o); gone(G,s); take(G,p); return g; } settle(G,s,10+p.id); }
  else if(how==='raze') gone(G,s); else s.owner=10+p.id;
  check(G); }
const band=(G,c)=>G.squads.filter(q=>q.own===2&&q.camp===c.id&&q.men.length); // 보드에 나온 부락 병사
function settle(G,s,owner){ s.type='village'; s.kinds=[pick(G,GOODS)]; s.gold=0; s.owner=owner; for(const q of band(G,s)) q.men=[]; }
function gone(G,s){ if(s.type==='camp') for(const q of band(G,s)) q.men=[]; G.squads=G.squads.filter(q=>q.men.length); delete G.tiles[s.pos].site; s.dead=1; s.men=[]; s.owner=-1; }
function check(G){ if(G.winner!=null) return; for(const k of [0,1]) if(!G.sites.some(s=>!s.dead&&s.type==='castle'&&s.owner===k)){ G.winner=1-k; G.phase='over'; } }

/* ---------- 배, 짐, 건설 ---------- */
function board(G,p,how){ if(p.boat) return false; if(how==='own'){ const b=G.boats.find(b=>b.owner===p.id&&nb(p.pos).includes(b.pos)); if(!b) return false; p.boat={own:1}; p.ap*=hull(p); ITEMS.forEach(i=>p.goods[i]+=b.goods[i]); G.boats.splice(G.boats.indexOf(b),1); return true; }
  if(!G.tiles[p.pos].pier) return false; const c=how==='buy'?PRICE.boat:PRICE.rent; if(p.gold<c) return false; p.gold-=c; p.boat={own:how==='buy'?1:0,home:p.pos}; p.ap*=hull(p); return true; }
function ashore(G,p,last){ const b=p.boat; p.boat=null; const o=empty(); while(load(p)>cap(p)){ const i=ITEMS.slice().sort((x,y)=>p.goods[y]-p.goods[x])[0]; p.goods[i]--; o[i]++; } if(b.own) G.boats.push({owner:p.id,pos:last,goods:o}); else drop(G,b.home,o); return sum(o); }
function piles(G,p){ const a=[]; if(G.piles[p.pos]) a.push(G.piles[p.pos]); for(const b of G.boats) if(sum(b.goods)&&nb(p.pos).includes(b.pos)) a.push(b.goods); return a; }
function take(G,p){ let n=0; for(const o of piles(G,p)) for(const i of ITEMS) while(o[i]&&load(p)<cap(p)){ o[i]--; p.goods[i]++; n++; } if(G.piles[p.pos]&&!sum(G.piles[p.pos])) delete G.piles[p.pos]; return n; }
function canBuild(G,p){ if(p.boat||G.tiles[p.pos].isle) return []; const T=G.tiles,o=[],here=T[p.pos]; for(const k of nb(p.pos)){ const t=T[k]; if(!t) continue;
    if(t.bridge) o.push({act:'unbridge',k,cost:PRICE.bridge*1.5}); else if(dry(here)&&span(G,k)) o.push({act:'bridge',k,cost:PRICE.bridge}); }
  for(const j of jumps(p.pos)){ if(G.roads[j.e]) o.push({act:'unroad',k:j.k,e:j.e,cost:PRICE.road*1.5}); else if(roadOk(G,j)) o.push({act:'road',k:j.k,e:j.e,cost:PRICE.road}); }
  if(here.pier==='river') o.push({act:'unpier',k:p.pos,cost:PRICE.pier*1.5}); else if(!here.pier&&here.site===undefined&&dry(here)&&nb(p.pos).some(k=>T[k]?.t==='river')) o.push({act:'pier',k:p.pos,cost:PRICE.pier}); return o; }
function construct(G,p,act,k){ const o=canBuild(G,p).find(x=>x.act===act&&x.k===k); if(!o||p.gold<o.cost) return false; const T=G.tiles;
  if(act==='unbridge'&&(G.squads.some(s=>s.pos===k)||G.players.some(x=>x.pos===k))) return false; p.gold-=o.cost; G.topo++;
  if(act==='road') G.roads[o.e]=1; if(act==='unroad') delete G.roads[o.e];
  if(act==='bridge') T[k].bridge=1; if(act==='unbridge'){ delete T[k].bridge; for(const e in G.roads) if(ends(e).includes(k)) delete G.roads[e]; }
  if(act==='pier') T[k].pier='river'; if(act==='unpier') delete T[k].pier; return true; }
function trade(G,a,b,give,get){ // give,get: {gold,item,n}
  const ok=(p,x)=>p.gold>=x.gold&&(!x.n||p.goods[x.item]>=x.n); if(!ok(a,give)||!ok(b,get)) return false;
  if(load(a)-give.n+get.n>cap(a)||load(b)-get.n+give.n>cap(b)) return false;
  a.gold+=get.gold-give.gold; b.gold+=give.gold-get.gold; if(give.n){ a.goods[give.item]-=give.n; b.goods[give.item]+=give.n; } if(get.n){ b.goods[get.item]-=get.n; a.goods[get.item]+=get.n; } return true; }

/* ---------- 진행 ---------- */
function create(seed,defs){
  const G={v:2,uid:1,seed:seed|0,round:1,turn:0,squads:[],piles:{},boats:[],roads:{},event:null,fire:null,flood:null,angry:[[],[]],coffer:[0,0],want:[0,0],topo:0,winner:null,phase:'start',report:[]};
  for(let land,i=0;;i++){ if(i%20===0) do land=grow(G,TILES); while(!land); G.roads={}; if(build(G,land)) break; }
  G.players=defs.map((d,i)=>({id:i,name:d.name,ai:!!d.ai,gold:200,goods:empty(),mercs:[],traders:0,wagons:0,horse:0,boat:null,pos:null,home:null,ap:0,roll:0,rolled:false,foe:[0,0],hit:[],deaths:0}));
  G.turn=defs.length-1; return G; // 시작 위치는 마지막 차례부터
}
const danger=(G,k)=>G.sites.some(s=>!s.dead&&s.type==='camp'&&hex(s.pos,k)<=TEMP.campRange);
const canStart=(G,k)=>{ const t=G.tiles[k]; return dry(t)&&!(siteAt(G,k)?.type==='camp'); };
function start(G,k){ if(G.phase!=='start'||!canStart(G,k)) return false; const p=G.players[G.turn]; p.pos=p.home=k; if(G.turn===0) begin(G); else G.turn--; return true; }
function begin(G){ G.phase='play'; const p=G.players[G.turn]; p.rolled=false; p.ap=0; p.dice=null; p.hit=[]; p.quote=null; }
function roll(G){ const p=G.players[G.turn]; if(p.rolled) return; p.dice=[1+ri(G,6)]; p.roll=p.dice[0]; p.ap=p.roll*swift(p); p.rolled=true; }
const reach=(G,p)=>dist(G,p.pos,p.ap,p.boat?'boat':'walk');
// 도적: 사람이 사는 곳(성, 마을, 부락)이 2칸 안에 없는 땅을 지날 때마다 나올 수 있다
const wild=(G,k)=>dry(G.tiles[k])&&!G.sites.some(s=>!s.dead&&hex(s.pos,k)<=TEMP.bandit.near);
const perils=(G,p,k)=>{ const r=reach(G,p); return p.boat||!(k in r.d)?0:way(G,p.pos,k,r).slice(1).filter(x=>wild(G,x)).length; }; // 가는 길에 도적이 나올 수 있는 타일 수
function move(G,p,k){ const r=reach(G,p); if(!(k in r.d)||k===p.pos) return null; const w=way(G,p.pos,k,r), raid={n:0,lost:0,slain:false}, risky=!p.boat&&w.slice(1).some(x=>wild(G,x));
  if(risky) for(const x of w.slice(1)){ if(!wild(G,x)||rnd(G)>=TEMP.bandit.chance) continue; raid.n++; if(p.mercs.length){ if(rnd(G)<TEMP.bandit.hurt){ p.mercs.splice(ri(G,p.mercs.length),1); raid.lost++; } } // 용병이 한 명 대신 쓰러진다
      else if(rnd(G)<TEMP.bandit.hurt){ raid.slain=true; raid.at=x; p.pos=x; p.quote=null; kill(G,p); return {w,left:0,raid,risky}; } }
  p.ap-=r.d[k]; p.pos=k; p.quote=null; let left=0; if(p.boat&&dry(G.tiles[k])) { left=ashore(G,p,w.at(-2)); p.ap=Math.floor(p.ap/hull(p)); } return {w,left,raid,risky}; }
// 왕국 턴이 있었으면 화면에서 재생할 장면 목록을 돌려준다
function endTurn(G){ let f=null; if(G.phase!=='play') return f; pay(G,G.players[G.turn]); G.turn++; if(G.turn>=G.players.length){ G.turn=0; f=kingdom(G); G.round++; } if(G.phase!=='over') begin(G); return f; }

// 용병비: 낼 수 있는 만큼만 내고, 못 낸 용병은 떠난다
function pay(G,p){ const n=Math.max(0,p.mercs.length-p.gold); p.mercs.splice(0,n); p.gold-=p.mercs.length; if(n) (G.notes??=[]).push({k:'pay',t:`${p.name} 님은 용병비가 모자라 용병 ${n}명이 떠났습니다.`}); }

// 왕국과 성이 밖에서 식량 1개를 사들이는 값
const foodCost=G=>TEMP.food[G.event?.kind]??TEMP.food.normal;
// 가진 무기와 갑옷, 군마로 병사를 강화한다
function gear(G,s){for(const m of s.men){ if(!m.c){ const w=['sword','bow','shield'].filter(i=>s.stock[i]); if(w.length){ m.c=pick(G,w); s.stock[m.c]--; } } if(!m.a&&s.stock.armor){ m.a=1; s.stock.armor--; } if(!m.h&&s.stock.horse){ m.h=1; s.stock.horse--; } } }

function kingdom(G){
  const field=[0,0],R=G.report=(G.notes||[]).splice(0),say=(k,t,pos)=>R.push({k,t,pos}), kn=['파란 왕국','빨간 왕국'], live=()=>G.sites.filter(s=>!s.dead);
  const nm=s=>(s.owner===0?'파란 왕국의 ':s.owner===1?'빨간 왕국의 ':s.owner>9?G.players[s.owner-10].name+'의 ':'중립 ')+label(s);
  const fallen=new Set(), extra=[0,0];
  for(const s of live()){ const S=SPEC[s.type]; s.lent=0; // 생산, 세금, 보충, 강화
    if(s.fish){ s.stock.fish=Math.max(s.stock.fish,Math.min(TEMP.isle.hold,s.stock.fish+TEMP.isle.fish)); for(const i of GOODS) if(!hit(G,s,i)&&held(s)<S.cap) s.stock[i]++; }
    else for(const i of s.kinds) if(!hit(G,s,i)) for(let n=S.make/s.kinds.length;n>0&&sum(s.stock)<S.cap;n--) s.stock[i]++;
    if(s.owner===0||s.owner===1){ const over=Math.max(0,s.gold+S.tax-S.tax*10); s.gold+=S.tax-over; G.coffer[s.owner]+=over; extra[s.owner]+=over; } // 한도를 넘는 금화는 왕국에 바친다
    else s.gold=Math.max(s.gold,Math.min(S.tax*10,s.gold+S.tax));
    if(G.round%2===0&&s.men.length+(s.type==='camp'?sum(band(G,s).map(q=>q.men.length)):0)<S.base) s.men.push({});
    while(s.stock.wheat>1&&s.men.length<S.base){ s.stock.wheat-=2; s.men.push({}); }
    while(s.stock.potato>1&&s.men.length<S.max){ s.stock.potato-=2; s.men.push({}); }
    gear(G,s);
  }
  for(const o of [0,1]) if(extra[o]) say('levy',`${kn[o]}의 성과 마을이 한도를 넘은 ${extra[o]} 금화를 왕국 세금으로 바쳤습니다.`);
  // 왕국 세금: 성과 마을의 세금과 따로 걷어 투석기를 먼저 만들고, 식량을 사서 병사를 충원하고, 100 금화를 남긴 나머지를 금화가 가장 적은 마을부터 나눠 준다
  for(const own of [0,1]){ const mine=live().filter(s=>s.owner===own&&s.type!=='camp'); for(const s of mine) G.coffer[own]+=TEMP.levy[s.type];
    // 투석기: 적진에 가장 가까운 성이 만든다. 병사도 아이템도 아니며 보드에 바로 나온다. 보드 위에 왕국마다 2대까지
    const E=live().filter(s=>s.owner===1-own), far=s=>{ const d=route(G,s.pos).d; return Math.min(...E.map(e=>d[e.pos]??1e9)); }, c=mine.filter(s=>s.type==='castle').sort((a,b)=>far(a)-far(b))[0];
    let n=0; while(c&&G.coffer[own]>=TEMP.catapultCost&&sum(G.squads.filter(q=>q.own===own&&q.c==='catapult').map(q=>q.men.length))<TEMP.catapults){ const h=c.stock.horse>0?1:0; c.stock.horse-=h; let q=G.squads.find(q=>q.own===own&&q.pos===c.pos&&!q.boat&&q.c==='catapult'&&!!q.h===!!h); if(!q) G.squads.push(q={id:G.uid++,own,c:'catapult',h,pos:c.pos,men:[]}); q.men.push({c:'catapult',h}); G.coffer[own]-=TEMP.catapultCost; n++; }
    for(const q of G.squads.filter(q=>q.own===own&&q.c==='catapult'&&!q.h&&q.men.length)){ const s=siteAt(G,q.pos); if(s&&s.owner===own&&s.stock.horse>=q.men.length){ s.stock.horse-=q.men.length; q.h=1; q.men.forEach(m=>m.h=1); const o=G.squads.find(o=>o!==q&&o.own===own&&o.c==='catapult'&&o.h&&o.pos===q.pos&&o.men.length); if(o) o.men.push(...q.men.splice(0)); } } // 자기 성이나 마을에 선 투석기도 군마를 쓴다
    if(n) say('build',`${nm(c)}이 왕국 세금으로 투석기 ${n}대를 만들었습니다.`,c.pos);
    // 식량 지원: 2개로 1명씩. 밀로 기본 인원까지 모두 채운 뒤 감자로 최대 인원까지. 병사가 가장 적은 비율인 곳부터
    const got=new Map(); for(const [i,top] of [['wheat','base'],['potato','max']]) for(;;){ const lack=s=>s.men.length/SPEC[s.type][top], s=mine.filter(s=>lack(s)<1).sort((a,b)=>lack(a)-lack(b))[0]; if(!s) break;
      const have=Math.min(2,s.stock[i]), cost=foodCost(G)*(2-have); if(G.coffer[own]-cost<G.want[own]) break; G.coffer[own]-=cost; s.stock[i]-=have; s.men.push({}); const o=got.get(s)||{wheat:0,potato:0}; o[i]++; got.set(s,o); }
    for(const [s,o] of got){ gear(G,s); say('levy',`${kn[own]}이 ${ITEMS.filter(i=>o[i]).map(i=>NAME[i]).join('과 ')}${o.potato?'를':'을'} 사들여 ${label(s)}에 병사 ${o.wheat+o.potato}명을 충원했습니다.`,s.pos); }
    // 재분배: 금화가 가장 적은 마을부터 1 금화씩. 마을이 모두 한도에 차면 성
    const to=new Set(); let g=0; while(G.coffer[own]>TEMP.reserve){ const s=mine.filter(s=>s.gold<SPEC[s.type].tax*10).sort((a,b)=>(a.type==='castle')-(b.type==='castle')||a.gold-b.gold)[0]; if(!s) break; s.gold++; G.coffer[own]--; g++; to.add(s); }
    G.want[own]=0; if(g) say('levy',`${kn[own]}이 남은 왕국 세금 ${g} 금화를 ${to.size}곳에 나눠 주었습니다.`,[...to][0].pos); }
  const stay=new Set(); for(const s of live()) if(s.type==='castle') rush(G,s,stay,say,nm);
  for(const s of live()){ const S=SPEC[s.type];
    if(s.owner===0||s.owner===1){ let go=s.men.length-S.guard; for(const m of shuffle(G,s.men).sort((a,b)=>stay.has(a)-stay.has(b)||!!b.h-!!a.h)){ if(go<=0) break; // 말을 탄 병사가 먼저, 탄 병사끼리만. 병과마다 10명까지 무리를 지어 출격
      let q=G.squads.find(q=>q.own===s.owner&&q.pos===s.pos&&q.c===(m.c||'')&&!!q.h===!!m.h); if(q&&q.men.length>=TEMP.stack) continue;
      if(!q) G.squads.push(q={id:G.uid++,own:s.owner,c:m.c||'',h:m.h?1:0,pos:s.pos,men:[]}); q.men.push(m); s.men.splice(s.men.indexOf(m),1); go--; } }
  }
  const frames=[],shot=(fx,pos)=>frames.push({fx,q:G.squads.filter(q=>q.men.length).map(q=>({id:q.id,own:q.own,c:q.c,h:q.h,b:q.boat,n:q.men.length,a:q.men.filter(m=>m.a).length,pos:pos?.[q.id]||q.pos})),s:G.sites.map(s=>[s.owner,s.men.length,s.type])});
  shot();
  // 왕국은 자기를 먼저 공격한 부락과만 싸운다
  const done=new Set(), pair=(a,b)=>Math.min(a.id,b.id)+'/'+Math.max(a.id,b.id); // 맞닿은 무리끼리는 한 번만 싸운다
  const mad=(q,id)=>G.angry[q.own].includes(id), foes=(q,e)=>e.men.length>0&&(e.own===2?mad(q,e.camp):e.own!==q.own), versus=(q,e)=>foes(q,e)&&!done.has(pair(q,e)), prey=(q,s)=>s.owner!==q.own&&(s.type!=='camp'||mad(q,s.id));
  const foeAt=(q,k)=>{ const e=G.squads.filter(e=>versus(q,e)&&e.pos===k), s=siteAt(G,k), t=s&&prey(q,s)?s:null, p=G.players.filter(p=>p.foe[q.own]&&p.pos===k&&!p.boat); return e.length||t||p.length?{k,e,s:t,p:p[0]}:null; };
  const walled=s=>!!s&&s.type!=='camp'&&s.men.length>0;
  const cab=q=>q.c!=='catapult'&&(!!q.boat||G.coffer[q.own]>=PRICE.rent), here=q=>(q.boat?'~':'')+q.pos; // 병사는 부두에서 왕국 세금 10 금화로 배를 탄다
  const aim=(q,busy)=>{ const r=march(G,q,busy,cab(q)); let b=null; const see=k=>{ if(k in r.d&&(!b||r.d[k]<r.d[b])) b=k; }, go=()=>way(G,here(q),b,r);
    if(q.c==='catapult'){ for(const s of live()) if(prey(q,s)&&walled(s)) see(s.pos); if(b) return go(); } // 투석기는 항상 수비군을 먼저 노린다
    for(const s of live()) if(prey(q,s)) see(s.pos);
    for(const e of G.squads) if(versus(q,e)&&(!e.boat||q.boat)) see(here(e));
    for(const p of G.players) if(p.foe[q.own]&&!p.boat) see(p.pos);
    return b&&go(); };
  const mate=(q,k)=>G.squads.find(o=>o!==q&&o.own===q.own&&o.c===q.c&&!!o.h===!!q.h&&o.men.length&&here(o)===k), fits=(q,k)=>{ const o=mate(q,k); if(siteAt(G,tileOf(k))?.type==='camp') return false; return !o||o.men.length+q.men.length<=TEMP.stack; };
  const enter=(q,k)=>{ q.pos=tileOf(k); q.boat=k[0]==='~'?1:0; const o=mate(q,k); if(o){ o.men.push(...q.men); q.men=[]; } };
  // 1단계: 모두 적 바로 앞까지 이동
  const trail={}, plans=[[],[]];
  const raise=(q,act,cost,pos)=>{ if(G.coffer[q.own]<cost){ if(act==='bridge') G.want[q.own]=cost; return false; } G.coffer[q.own]-=cost; G.topo++; say('build',`${kn[q.own]}의 병사들이 왕국 세금 ${cost} 금화로 ${act==='bridge'?'다리를':'도로를'} 놓았습니다.`,pos); return true; };
  for(const q of shuffle(G,G.squads)){ if(q.own===2||!q.men.length) continue; let w,at,stuck; const shovel=q.c!=='catapult';
    for(const busy of [null,k=>k!==here(q)&&!fits(q,k)]){ w=aim(q,busy); at=0; stuck=false; if(!w) break; let ap=TEMP.speed?TURN:0, fare=false; const end=tileOf(w.at(-1)), aimed=foeAt(q,end), shy=ranged(q.c)&&aimed&&(q.c==='catapult'||aimed.e.length||aimed.p||aimed.s?.men.length);
      for(let i=1;i<w.length;i++){ const k=tileOf(w[i]), last=tileOf(w[i-1]), sea=w[i][0]==='~', was=w[i-1][0]==='~'; if(foeAt(q,k)||shy&&(hex(last,end)===1||hex(last,end)===2&&sight(G,last,end))) break;
        if(!sea&&!open(G,k)){ if(at!==i-1||!shovel||!raise(q,'bridge',PRICE.bridge,k)) break; G.tiles[k].bridge=1; }
        if(shovel&&!sea&&!was&&at===i-1&&i+1<w.length&&G.tiles[k].t==='mount'&&w[i+1][0]!=='~') plans[q.own].push([w[i-1],w[i+1],q]);
        ap-=stride(G,q,w[i-1],w[i]); if(ap<0) break; if(sea&&!was) fare=true; if(fare&&G.coffer[q.own]<PRICE.rent) break;
        if(fits(q,w[i])){ at=i; if(fare){ fare=false; G.coffer[q.own]-=PRICE.rent; say('build',`${kn[q.own]}의 병사 ${q.men.length}명이 왕국 세금 ${PRICE.rent} 금화로 배를 탔습니다.`,last); } } else if(!at) stuck=true; }
      if(at||!stuck) break; } // 아군에 막혀 꼼짝 못 하면 돌아가는 길을 찾는다
    if(!w) continue;
    trail[q.id]={w:w.slice(0,at+1),q:{id:q.id,own:q.own,c:q.c,h:q.h,n:q.men.length,a:q.men.filter(m=>m.a).length}}; if(at) enter(q,w[at]); }
  // 도로는 다리를 모두 놓고도 금화가 남을 때 놓는다. 자기 성과 마을을 잇는 길을 먼저, 그다음 병사가 지나는 산 옆
  for(const own of [0,1]){ const rich=()=>G.coffer[own]>=PRICE.road+(G.want[own]||0), lay=(a,b)=>{ const j=jumps(a).find(j=>j.k===b); if(!j||G.roads[j.e]||!roadOk(G,j)||foe(j.a)||foe(j.b)) return false; if(!raise({own},'road',PRICE.road,a)) return false; G.roads[j.e]=1; return true; }, foe=k=>G.squads.some(e=>e.own!==own&&e.men.length&&e.pos===k);
    while(rich()){ const j=supply(G,own,k=>foe(k)); if(!j||!lay(j[0],j[1])) break; }
    for(const [a,b,q] of plans[own]) if(rich()&&q.men.length) lay(a,b); }
  // 부락의 병사도 함께 움직인다
  const raids=live().filter(s=>s.type==='camp').flatMap(c=>sally(G,c,trail));
  for(const q of G.squads) if(q.men.length&&!trail[q.id]) trail[q.id]={w:[here(q)],q:{id:q.id,own:q.own,c:q.c,h:q.h,n:q.men.length,a:q.men.filter(m=>m.a).length}};
  const len=Math.max(0,...Object.values(trail).map(t=>t.w.length)); for(let i=1;i<len;i++) frames.push({move:1,q:Object.values(trail).map(t=>{ const x=t.w[Math.min(i,t.w.length-1)]; return {...t.q,b:x[0]==='~'?1:0,pos:tileOf(x)}; }),s:G.sites.map(s=>[s.owner,s.men.length,s.type])});
  // 2단계: 맞닿은 적과 한 번씩 싸우고, 이기면 그 타일로 들어감. 궁수와 투석기는 한 칸 떨어진 적도 공격
  for(const act of shuffle(G,[...G.squads.filter(q=>q.own<2).map(q=>({q})),...raids])){ const q=act.q; if(G.phase==='over') break; if(!q.men.length) continue;
    if(act.t){ strike(G,act,done,pair,fallen,say,shot,kn); continue; }
    const w=aim(q)?.map(tileOf), next=q.boat?nb(q.pos).filter(k=>water(G.tiles[k])||dry(G.tiles[k])):links(G,q.pos).map(x=>x[0]), spots=[...new Set([...next,...(ranged(q.c)?nb(q.pos).flatMap(nb).filter(k=>G.tiles[k]&&hex(k,q.pos)===2&&sight(G,q.pos,k)):[])])].filter(k=>{ const f=foeAt(q,k); return f&&(next.includes(k)&&q.c!=='catapult'||f.e.length||f.p||f.s?.men.length); }); if(!spots.length) continue;
    const engine=q.c==='catapult', walls=engine?spots.filter(k=>walled(foeAt(q,k).s)):[], near=walls.length?walls:spots, far=k=>ranged(q.c)&&hex(k,q.pos)===2, k=w&&near.includes(w[1])?w[1]:w&&near.includes(w.at(-1))?w.at(-1):pick(G,near), f=foeAt(q,k), who=f.s&&nm(f.s), from=q.pos; let la=0,lb=0,slain=false;
    for(let n=0;n<TEMP.fights&&q.men.length&&!slain;n++){ const D=[...f.e.flatMap(e=>e.men),...(f.s?f.s.men:[]),...(f.p?f.p.mercs:[])], size=D.length; if(!size&&!f.p) break;
      const r=battle(G,q.men,D,{hero:!!f.p,wall:f.s&&f.s.type!=='camp'?f.s.men:[],far:far(k)}); f.e.forEach(e=>done.add(pair(q,e))); la+=r.lost[0]; lb+=r.lost[1]; slain=r.slain; const keep=new Set(D), cut=a=>a.filter(m=>keep.has(m)); for(const e of f.e) e.men=cut(e.men); if(f.s) f.s.men=cut(f.s.men); if(f.p) f.p.mercs=cut(f.p.mercs); }
    if(slain){ say('dead',`${f.p.name} 님이 ${kn[q.own]}에게 쓰러졌습니다.`,k); kill(G,f.p); fallen.add(f.p); } else if(f.p) say('hurt',`${f.p.name} 님의 상단이 ${kn[q.own]}에게 공격받았습니다.`,k);
    const clear=!engine&&next.includes(k)&&!G.squads.some(e=>e.pos===k&&foes(q,e))&&!(f.s&&f.s.men.length)&&(!f.p||slain);
    if(f.s){ if(clear&&q.men.length){ if(f.s.type==='camp') settle(G,f.s,q.own); f.s.owner=q.own; f.s.men=q.men.splice(0,SPEC[f.s.type].max); say('take',`${kn[q.own]}이 ${who}을 점령했습니다.`,k); check(G); } else if(la+lb) say('war',`${kn[q.own]}이 ${who}을 공격했습니다. 공격 쪽 ${la}명, 수비 쪽 ${lb}명이 쓰러졌습니다.`,k); }
    else { field[q.own]+=la; if(f.e.some(e=>e.own<2)) field[1-q.own]+=lb; else if(f.e.length&&lb) say('war',`${kn[q.own]}이 부락의 병사 ${lb}명을 쓰러뜨렸습니다.`,k); const to=(q.boat&&water(G.tiles[k])?'~':'')+k; if(clear&&q.men.length&&fits(q,to)) enter(q,to); }
    shot({from,to:k,own:q.own,la,lb,take:!!f.s&&clear}); }
  G.squads=G.squads.filter(q=>q.men.length);
  if(field[0]+field[1]) say('war',`들판 전투에서 파란 병사 ${field[0]}명, 빨간 병사 ${field[1]}명이 쓰러졌습니다.`);
  G.squads=G.squads.filter(q=>q.men.length);
  if(G.phase!=='over') events(G,say);
  shot(); return frames;
}

// 자기 성과 마을을 잇는 도로에서 다음에 놓을 한 칸. 가까운 곳끼리 차례로 잇고, 이미 이어진 쪽에서부터 이어 나간다
function supply(G,own,blocked){ const S=G.sites.filter(s=>!s.dead&&s.type!=='camp'&&s.owner===own); if(S.length<2) return null;
  const home=new Set([S[0]]), E=[]; while(home.size<S.length){ let b=null; for(const a of home){ const d=full(G,a.pos).d; for(const c of S) if(!home.has(c)&&c.pos in d&&(!b||d[c.pos]<b[0])) b=[d[c.pos],a,c]; } if(!b){ const c=S.find(c=>!home.has(c)); home.add(c); continue; } E.push(b); home.add(b[2]); }
  for(const [,a,c] of E.sort((x,y)=>x[0]-y[0])){ const r=paved(G,a.pos,c.pos,blocked); if(r) return r; }
  return null; }
// 도로를 놓을 수 있는 면을 따라 가장 짧게 걷는 길을 찾고, 아직 도로가 아닌 첫 면을 돌려준다
function paved(G,from,to,blocked){ const d={[from]:0}, prev={}, B=[[from]];
  for(let x=0;x<B.length;x++) for(let n=0;B[x]&&n<B[x].length;n++){ const k=B[x][n]; if(d[k]!==x) continue; if(k===to){ x=1e9; break; }
    const L=[...nb(k).filter(m=>open(G,m)).map(m=>[m,G.tiles[m].t==='mount'?40:20]),...jumps(k).filter(j=>G.tiles[j.k]&&(G.roads[j.e]||roadOk(G,j))&&!blocked(j.a)&&!blocked(j.b)).map(j=>[j.k,G.roads[j.e]?20:21])];
    for(const [m,c] of L){ const y=x+c; if(y<(d[m]??Infinity)){ d[m]=y; prev[m]=k; (B[y]||(B[y]=[])).push(m); } } }
  if(!(to in d)) return null; const w=[to]; while(w[0]!==from) w.unshift(prev[w[0]]);
  for(let i=1;i<w.length;i++){ const j=jumps(w[i-1]).find(j=>j.k===w[i]); if(j&&!G.roads[j.e]) return [w[i-1],w[i]]; } return null; }

// 점령당할 것 같은 성: 이번 턴에 닿을 수 있는 적이 수비병보다 많거나 상성에서 앞설 때
function threat(G,s){ const near=dist(G,s.pos,TEMP.ride+1,'walk').d, E=G.squads.filter(q=>q.own<2&&q.own!==s.owner&&(q.boat?hex(q.pos,s.pos)<=5:near[q.pos]<=pace(q)+1)).flatMap(q=>q.men); if(!E.length) return null;
  const edgeOf=(A,B)=>A.reduce((n,a)=>n+B.filter(b=>armed(a)&&BEATS[a.c]===b.c).length,0);
  return E.length>Math.min(s.men.length,SPEC[s.type].guard)||edgeOf(E,s.men)>edgeOf(s.men,E)?E:null; }
// 긴급 구매: 10 금화에 필요한 아이템 1개. 식량은 흉년 20, 풍년 5 금화. 금화가 있고 쓸 곳이 있는 한 계속 산다
function rush(G,s,stay,say,nm){ const S=SPEC[s.type],fp=foodCost(G),E=s.gold>=Math.min(10,fp)&&threat(G,s); if(!E) return; const got={};
  for(;;){ const m=s.men.find(m=>!m.c), u=s.men.find(m=>!m.a), food=s.men.length<S.base?'wheat':s.men.length<S.max?'potato':null, eat=food&&(s.stock[food]?s.gold>=fp:s.gold>=2*fp&&sum(s.stock)<S.cap); let i;
    if(eat) i=food; else if(m&&s.gold>=10){ const c=pick(G,E).c; i=Object.keys(BEATS).find(k=>BEATS[k]===c)||pick(G,Object.keys(BEATS)); } else if(u&&s.gold>=10) i='armor'; else break;
    s.gold-=i===food?fp:10; got[i]=(got[i]||0)+1; if(i==='armor'){ u.a=1; stay.add(u); } else if(i!==food){ m.c=i; stay.add(m); } else if(s.stock[i]){ s.stock[i]--; const x={}; s.men.push(x); stay.add(x); } else s.stock[i]++; }
  if(sum(got)) say('buy',`${nm(s)}이 위급해 ${Object.entries(got).map(([i,n])=>`${NAME[i]} ${n}개`).join(', ')}를 급히 샀습니다.`,s.pos); }

// 부락: 범위 안의 모든 무리에게 검은 일반 병사를 나누어 보내고, 아무도 없으면 돌아간다. 누가 누구를 칠지 돌려준다
function sally(G,c,trail){
  const near=k=>hex(k,c.pos)<=TEMP.campRange, T=shuffle(G,[...G.players.filter(p=>near(p.pos)).map(p=>({p})),...G.squads.filter(q=>q.own<2&&q.men.length&&near(q.pos)).map(q=>({q}))]), used=new Set(), plan=[];
  const at=t=>t.p?t.p.pos:t.q.pos, size=q=>({id:q.id,own:2,c:'',n:q.men.length,a:0}), mine=()=>band(G,c);
  const spot=(q,ok)=>{ const r=dist(G,q.pos,6,'walk'), cost=k=>r.d[k]+(k!==c.pos&&siteAt(G,k)?99:0), k=Object.keys(r.d).filter(k=>near(k)&&!G.squads.some(o=>o!==q&&o.own===2&&o.men.length&&o.pos===k)&&ok(k)).sort((a,b)=>cost(a)-cost(b))[0]; return k&&way(G,q.pos,k,r); };
  const go=(q,w)=>{ trail[q.id]={w,q:size(q)}; q.pos=w.at(-1); };
  if(!T.length){ for(const q of mine()){ const r=full(G,c.pos).d, w=spot(q,k=>k===c.pos)||spot(q,k=>r[k]<r[q.pos]); if(w) go(q,w); if(q.pos===c.pos) c.men.push(...q.men.splice(0)); } return plan; }
  T.forEach((t,n)=>{ const to=at(t), by=k=>k!==to&&hex(k,to)===1, add=(q,w)=>{ go(q,w); used.add(q.id); plan.push({q,t}); };
    for(const q of mine()) if(!used.has(q.id)){ const w=spot(q,by); if(w) return add(q,w); }
    const split=(from,pos,k)=>{ const q={id:G.uid++,own:2,c:'',camp:c.id,pos,men:from.splice(0,k)}; G.squads.push(q); const w=spot(q,by); if(w){ add(q,w); return true; } from.push(...q.men.splice(0)); G.squads.pop(); return false; };
    const spare=c.men.length-TEMP.campGuard; if(spare>0&&split(c.men,c.pos,Math.ceil(spare/(T.length-n)))) return;
    const big=mine().filter(q=>q.men.length>1).sort((a,b)=>b.men.length-a.men.length)[0]; if(big&&split(big.men,big.pos,big.men.length>>1)){ if(trail[big.id]) trail[big.id].q=size(big); return; }
    const q=mine().find(q=>hex(q.pos,to)===1); if(q) plan.push({q,t}); }); // 병사가 모자라면 맞닿은 무리가 한 번 더
  return plan;
}
function strike(G,{q,t},done,pair,fallen,say,shot,kn){ const to=t.p?t.p.pos:t.q.pos; if(hex(q.pos,to)!==1||(t.q?!t.q.men.length||done.has(pair(q,t.q)):fallen.has(t.p))) return;
  const r=battle(G,q.men,t.q?t.q.men:t.p.mercs,{hero:!!t.p});
  if(t.q){ done.add(pair(q,t.q)); const a=G.angry[t.q.own]; say('war',`부락이 ${kn[t.q.own]} 병사를 습격했습니다. 부락 ${r.lost[0]}명, 왕국 ${r.lost[1]}명이 쓰러졌습니다.`,to); if(!a.includes(q.camp)) a.push(q.camp); }
  else if(r.slain){ say('dead',`${t.p.name} 님이 부락의 습격으로 쓰러졌습니다.`,to); kill(G,t.p); fallen.add(t.p); }
  else say('hurt',`${t.p.name} 님의 상단이 부락의 습격을 받아 용병 ${r.lost[1]}명을 잃었습니다.`,to);
  shot({from:q.pos,to,own:2,la:r.lost[0],lb:r.lost[1]}); }
// 흉년·풍년은 모든 곳에, 산불과 범람은 그 근처에만 영향을 준다
function events(G,say){
  for(const k of ['event','fire','flood']) if(G[k]&&--G[k].left<=0){ say('event',{event:G.event?.kind==='bad'?'흉년이':'풍년이',fire:'산불이',flood:'범람이'}[k]+' 끝났습니다.'); G[k]=null; }
  const come=['bad','good'].filter(()=>rnd(G)<TEMP.harvest.chance); // 흉년과 풍년은 따로 굴리되 함께 있을 수는 없다
  if(!G.event&&come.length){ G.event={kind:pick(G,come),left:TEMP.harvest.len}; say('event',G.event.kind==='bad'?'흉년이 들어 밀과 감자가 5 금화가 됩니다. 창고에 많은 곳은 3 금화에 사들입니다.':'풍년이 들어 밀과 감자가 어디서나 1 금화가 됩니다.'); }
  const T=G.tiles, land=Object.keys(T), by=(tiles,n)=>G.sites.filter(s=>!s.dead&&s.type!=='camp'&&tiles.some(k=>hex(k,s.pos)<=n)).map(s=>s.id);
  const begin=(k,from,spread,text)=>{ if(G[k]||rnd(G)>=TEMP[k].chance) return; for(const c of shuffle(G,from)){ const tiles=spread(c), sites=by(tiles,TEMP[k].near); if(sites.length){ G[k]={tiles,sites,left:TEMP[k].len}; say('event',text(sites.length),c); return; } } };
  begin('fire',land.filter(k=>T[k].t==='mount'),c=>{ const o=[c]; for(const k of o) for(const m of nb(k)) if(T[m]?.t==='mount'&&!o.includes(m)) o.push(m); return o; },n=>`산불이 났습니다. 근처 ${n}곳은 활을 만들지 못하고 활 값이 한 단계 오릅니다.`);
  const wet=[...new Set(land.flatMap(k=>T[k].t==='river'?[k]:dry(T[k])?nb(k).filter(m=>!T[m]||T[m].t==='sea'):[]))];
  begin('flood',wet,c=>wet.filter(k=>hex(k,c)<=TEMP.flood.size),n=>`물이 범람했습니다. 근처 ${n}곳은 식량을 만들지 못하고 식량 값이 한 단계 오릅니다.`);
}
const upgrade=G=>{ G.fire??=null; G.flood??=null; G.angry??=[[],[]]; G.coffer??=[0,0]; G.want??=[0,0]; for(const o of [0,1]){ let n=TEMP.catapults; for(const q of G.squads) if(q.own===o&&q.c==='catapult'){ q.men.length=Math.min(q.men.length,n); n-=q.men.length; } } G.squads=G.squads.filter(q=>q.men.length); for(const o of [...G.sites.map(s=>s.stock),...G.players.map(p=>p.goods),...Object.values(G.piles),...G.boats.map(b=>b.goods)]) { delete o.catapult; o.horse??=0; o.fish??=0; } for(const m of [...G.sites.flatMap(s=>s.men),...G.players.flatMap(p=>p.mercs)]) if(m.c==='catapult') delete m.c; for(const p of G.players) if(p.quote&&'id' in p.quote) p.quote=null; else p.quote??=null; return G; }; // 이전 판에서 저장한 게임

/* ---------- AI 상인: 한 번 움직일 때마다 이익이 가장 큰 거래를 고른다 ---------- */
function aiStart(G){ const S=G.sites.filter(s=>s.type!=='camp'); let b=[-1e9]; for(const s of S){ if(G.players.some(p=>p.pos===s.pos)) continue; const v=S.filter(o=>hex(o.pos,s.pos)<=5).length-(danger(G,s.pos)?3:0)+rnd(G); if(v>b[0]) b=[v,s.pos]; } start(G,b[1]); }
function gain(G,p,a,b,i,have){ // a에서 사서 b에 팔 때의 이익 추정
  if(!buys(b,i)||a&&!sells(a,i)) return [0,0];
  let n=0,g=0,gold=p.gold,bg=b.gold,room=SPEC[b.type].cap-held(b),max=have?p.goods[i]:cap(p)-load(p),c=have?0:buyPrice(G,p,a,i),s=sellPrice(G,b,i); while(n<max&&n<room){ if((!have&&(a.stock[i]-n<1||gold<c||s<=c))||bg<s) break; gold-=c; bg-=s; g+=s-c; n++; } return [n,g]; }
// AI 상인의 뱃길: 강 위의 from에서 각 거점까지 내려서 걷는 길(land)과 배에서 거래하는 길(dock). 거리는 걷는 이동력으로 센다
const SC=new WeakMap();
function sail(G,from,K){ const key=from+'/'+K; let c=SC.get(G); if(!c||c.topo!==G.topo||c.dead!==G.sites.filter(s=>s.dead).length) SC.set(G,c={topo:G.topo,dead:G.sites.filter(s=>s.dead).length,m:{}}); if(c.m[key]) return c.m[key];
  const b=dist(G,from,1e9,'boat').d,o={land:{},dock:{}}; for(const s of G.sites) if(!s.dead&&s.type!=='camp'){ const f=full(G,s.pos).d; let m=null; for(const x in b) if(x!==from&&x in f&&dry(G.tiles[x])){ const d=b[x]/K+f[x]; if(!m||d<m.d) m={d,x}; } if(m) o.land[s.id]=m;
    let q=null; for(const x of nb(s.pos)) if(x in b&&water(G.tiles[x])){ const d=b[x]/K; if(!q||d<q.d) q={d,x}; } if(q) o.dock[s.id]=q; } return c.m[key]=o; }
function aiTurn(G,onStep){ const p=G.players[G.turn]; roll(G); const S=()=>G.sites.filter(s=>!s.dead&&s.type!=='camp'), LC=10+5*p.traders+20*p.wagons, piers=Object.keys(G.tiles).filter(k=>G.tiles[k].pier), K=hull(p), av=3.5*(p.horse?2:1);
  const toll=(from,to,r)=>{ let n=0,k=to; while(k!==from){ if(!open(G,k)) n++; k=r.prev[k]; } return n; }, B=TEMP.detour, D1=(r,from,k)=>{ const n=toll(from,k,r); return [r.d[k]-n*B,n*PRICE.bridge]; };
  // 땅 위의 from에서 각 거점까지: 걷기와 배
  const opts=(from,to)=>{ const o=[],r=route(G,from); if(to.pos in r.d){ const [x,c]=D1(r,from,to.pos); o.push({how:'walk',x,c,loss:c/2}); } const f=full(G,from).d; let m=null,q=null; for(const P of piers) if(P in f){ const a=sail(G,P,K); const l=a.land[to.id],k=a.dock[to.id]; if(l&&(!m||f[P]+l.d<m.x)) m={how:'land',x:f[P]+l.d,c:10,loss:10,P,tile:l.x}; if(k&&(!q||f[P]+k.d<q.x)) q={how:'dock',x:f[P]+k.d,c:10,loss:10,P,tile:k.x}; } if(m) o.push(m); if(q) o.push(q); return o; };
  for(let it=0;it<60;it++){ const inb=!!p.boat, ap=inb?p.ap/K:p.ap, T=x=>x<=ap?x/40:1+(x-ap)/av; const held=ITEMS.filter(i=>p.goods[i]>0); let b=null;
    const first=to=>{ if(!inb) return opts(p.pos,to); const a=sail(G,p.pos,K),o=[]; if(a.land[to.id]) o.push({how:'land',x:a.land[to.id].d,c:0,loss:0,tile:a.land[to.id].x}); if(a.dock[to.id]) o.push({how:'dock',x:a.dock[to.id].d,c:0,loss:0,tile:a.dock[to.id].x}); return o; };
    const boat=p.boat; const withCap=(big,f)=>{ p.boat=big?{}:null; const v=f(); p.boat=boat; return v; };
    if(held.length){ const over=load(p)>LC; for(const s of S()) for(const o of first(s)){ if(o.c>p.gold||over&&o.how==='land') continue; let g=-o.loss; for(const i of held) g+=gain(G,p,null,s,i,true)[1]; const v=g/(T(o.x)+.4); if(g>0&&(!b||v>b.v)) b={v,to:s,go:'sell',o}; } }
    else for(const a of S()) for(const o1 of first(a)){ if(o1.c>p.gold) continue; for(const o of S()) if(o!==a){ let L; if(o1.how==='dock'){ const k=sail(G,o1.tile,K).dock[o.id]; L=k?[{how:'dock',x:k.d,c:0,loss:0}]:[]; } else L=opts(a.pos,o).filter(z=>z.how!=='dock'); for(const o2 of L){ if(o1.c+o2.c>p.gold) continue; for(const i of ITEMS){ const keep=p.gold; p.gold-=o1.c+o2.c; const [n,g0]=withCap(o1.how==='dock',()=>gain(G,p,a,o,i,false)); p.gold=keep; const g=g0-o1.loss-o2.loss; if(g<=0||!n) continue; const v=g/(T(o1.x+o2.x)+.4); if(!b||v>b.v) b={v,to:a,go:'buy',i,n,o:o1}; } } } }
    if(!b){ if(inb){ const r=reach(G,p).d,k=Object.keys(r).filter(k=>dry(G.tiles[k])&&k!==p.pos).sort((a,b)=>r[a]-r[b])[0]; if(k){ move(G,p,k); continue; } } break; }
    const o=b.o; let there=false;
    if(o.how==='walk'){ const r=route(G,p.pos); if(b.to.pos!==p.pos){ const w=way(G,p.pos,b.to.pos,r), i=w.findIndex(k=>!open(G,k)); if(i===1){ if(!construct(G,p,'bridge',w[1])) break; continue; }
      const end=i<0?w.length-1:i-1, f=full(G,p.pos); if(f.d[w[end]]<=p.ap){ const was=p.deaths; move(G,p,w[end]); onStep?.(p); if(p.deaths!==was) break; if(i>0) continue; there=true; } else { let k=null; for(const x of w.slice(0,end+1)) if(f.d[x]<=p.ap&&x!==p.pos&&!danger(G,x)) k=x; if(k) move(G,p,k); break; } } else there=true; }
    else { if(!p.boat){ if(p.pos!==o.P){ const w=way(G,p.pos,o.P), f=full(G,p.pos).d; let k=null; for(const x of w) if(f[x]<=p.ap&&x!==p.pos&&(x===o.P||!danger(G,x))) k=x; if(!k) break; const was=p.deaths; move(G,p,k); if(p.deaths!==was||k!==o.P) break; } if(!board(G,p,'rent')) break; }
      if(p.pos!==o.tile){ const r=reach(G,p), all=dist(G,p.pos,1e9,'boat'), w=way(G,p.pos,o.tile,all); if(!w) break; let k=null; for(const x of w) if(x in r.d&&x!==p.pos) k=x; if(!k) break; move(G,p,k); if(k!==o.tile) break; }
      if(o.how==='land') continue; there=true; }
    if(!there) continue;
    if(b.go==='buy'){ const n=Math.min(b.n,Math.floor(p.gold/Math.max(1,buyPrice(G,p,b.to,b.i)))); if(!buy(G,p,b.i,n,b.to.id)[0]) break; } else { const g=p.gold; held.forEach(i=>sell(G,p,i,99,b.to.id)); if(p.gold===g) break; }
    if(p.gold>=80&&!p.horse&&stable(G,p,b.to.id)) shop(G,p,'horse',b.to.id); else if(p.gold>=150&&p.wagons<2) shop(G,p,'wagon',b.to.id);
  }
  if(!p.boat&&danger(G,p.pos)){ const r=reach(G,p); const k=Object.keys(r.d).filter(k=>!danger(G,k)).sort((a,b)=>r.d[a]-r.d[b])[0]; if(k&&k!==p.pos) move(G,p,k); }
}
return {cost,ride,GOODS,label,held,span,dry,water,barterAll,stable,pace,docks,shopAt,swift,ends,jumps,links,ITEMS,NAME,CLASS,SPEC,PRICE,TEMP,DIRS,K,P,nb,hex,edge,sum,empty,rnd,create,canStart,start,roll,reach,move,endTurn,siteAt,unit,buyPrice,sellPrice,cap,load,buy,sell,barter,people,shop,hireMax,hire,equip,dismiss,attack,canAttack,wild,perils,route,claim,board,piles,take,canBuild,construct,trade,danger,aiStart,aiTurn,dist,hit,upgrade,kill,threat,sells,buys,battle,sight,rush,foodCost,chance};
})();
if (typeof module!=='undefined') module.exports=D;
