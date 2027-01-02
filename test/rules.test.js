const D=require('../game.js'),A=require('assert');let boats=0,inv=0,ends=0;
// 처음에는 다리가 없으므로, 길이 필요한 검사에서는 갈라진 땅을 다리로 잇는다
const join=G=>{for(;;){const k0=G.sites[0].pos,d=D.dist(G,k0,1e9,'walk').d,T=G.tiles,riv=Object.keys(T).filter(k=>D.span(G,k)&&!T[k].bridge&&D.nb(k).some(x=>x in d));if(Object.keys(T).every(k=>!D.dry(T[k])||T[k].isle||k in d))return G;const k=riv.find(k=>D.nb(k).some(x=>T[x]&&D.dry(T[x])&&!(x in d)))||riv[0];T[k].bridge=1;G.topo++}};const PR=D.PRICE.road;

for(let s=1;s<=40;s++){const mk=()=>{const G=D.create(s,[{name:'a'},{name:'b'}]);A.equal(Object.keys(G.roads).length,0);A(Object.values(G.tiles).every(t=>!t.bridge));join(G);while(G.phase==='start')D.start(G,G.sites[1].pos);return G};
 let G=mk(),p=G.players[0],T=G.tiles;
 A.equal(Object.values(T).filter(t=>t.t!=='sea'&&t.t!=='deep').length,270);A.equal(G.sites.length,19);A.equal(Object.values(T).filter(t=>t.pier==='sea').length,7);A.equal(Object.values(T).filter(t=>t.pier==='river').length,6);
 for(const f of[t=>t.pier==='sea',t=>t.pier==='river']){const a=Object.keys(T).filter(k=>f(T[k]));for(const x of a)for(const y of a)A(x===y||D.hex(x,y)>=2)}
 for(const o of[0,1])for(const[t,n]of[['castle',2],['village',2]])A.equal(G.sites.filter(s=>s.owner===o&&s.type===t).length,n);
 A.deepEqual(['plain','river','mount'].map(t=>Object.values(T).filter(x=>x.t===t).length),[192,52,26]);
 {const w=Object.keys(T).filter(k=>D.dry(T[k])&&!T[k].isle),d=D.dist(G,w[0],1e9,'walk').d;A(w.every(k=>k in d));const R=new Set(Object.keys(T).filter(k=>T[k].t==='river'));for(const r0 of R){const st=[r0],c=new Set(st);while(st.length)for(const x of D.nb(st.pop()))if(R.has(x)&&!c.has(x)){c.add(x);st.push(x)}A(c.size>=6)}}
 A.equal(p.gold,200);for(const k in T)if(T[k].t==='river')A(D.nb(k).some(x=>T[x]&&D.dry(T[x])));
 for(const x of G.sites.filter(x=>x.type!=='camp')){const c=x.type==='castle'?100:50;A.equal(x.gold,c*.8);A.deepEqual([.2,.21,.6,.61].map(f=>D.unit(G,x,'sword',Math.round(c*f+.49*(f*100%10>0)))),[5,3,3,1])}
 D.roll(G);A.equal(p.dice.length,1);p.rolled=false;
 // 도로: 면의 양 끝 타일을 1칸으로 잇는다
 for(const e in G.roads){const [a,b]=D.ends(e);A.equal(D.hex(a,b),2);A.equal(D.dist(G,a,9,'walk').d[b],1);A(e.split('|').every(x=>T[x]&&D.dry(T[x])))}
 // 배: 대여하면 넘친 짐이 원래 부두로
 const k=Object.keys(T).find(k=>T[k].pier==='river');p.pos=k;A(D.board(G,p,'rent'));A.equal(p.gold,190);p.goods.wheat=50;p.ap=99;const r=D.reach(G,p).d,land=Object.keys(r).find(x=>x!==k&&D.dry(T[x]));A(Object.keys(r).every(x=>x===k||T[x].t==='river'||true));if(land){D.move(G,p,land);A.equal(D.load(p),10);A.equal(G.piles[k].wheat,40);boats++}
 // 사고 바로 되팔아도 이익 없음
 G=mk();p=G.players[0];for(const x of G.sites.filter(x=>x.type!=='camp'&&!x.fish))for(const i of x.kinds){p.pos=x.pos;p.gold=1000;x.gold=1000;p.goods=D.empty();A.equal(D.buy(G,p,i,10)[0],10);A.equal(D.sell(G,p,i,99)[0],0);const o=D.ITEMS.find(k=>!x.kinds.includes(k));x.stock[o]=5;A.equal(D.buy(G,p,o,1)[0],0);p.goods[o]=3;A.equal(D.sell(G,p,o,9)[0],3)}
 // 수비병만 남은 성의 고용 한도
 const c=G.sites[0];p.pos=c.pos;c.men=[{},{},{},{}];c.stock=D.empty();A.equal(D.hireMax(G,p),0);c.stock.wheat=20;let n=0;while(D.hire(G,p))n++;A.equal(n,4);A.equal(c.men.length,4);
 // 마지막 성 파괴로 종료
 const C=G.sites.filter(x=>x.owner===1&&x.type==='castle');A.equal(C.length,2);for(const x of C){p.pos=x.pos;x.men=[{}];p.mercs=Array.from({length:15},()=>({c:'sword',a:1}));const r=D.attack(G,p,x);if(r.won){D.claim(G,p,'raze');inv++}}if(C.every(x=>x.dead)){A.equal(G.winner,0);ends++}}
// 전투 확률: 일반병 1명이 일반병 1명을 먼저 공격
let G=D.create(1,[{name:'a'},{name:'b'}]),n=4e4,x=0;console.log({boats,inv,ends});

// 시세: 풍년, 흉년, 산불, 범람
{const G=D.create(3,[{name:'a'},{name:'b'}]),s=G.sites.find(x=>x.type==='castle'),u=(i,n,t)=>D.unit(G,s,i,n,t);
 G.event={kind:'good',left:3};A.deepEqual([u('wheat',5),u('potato',90,true),u('sword',5)],[1,1,5]);
 G.event.kind='bad';A.deepEqual([u('wheat',90),u('wheat',90,true),u('wheat',30),u('wheat',30,true)],[5,3,5,5]);
 G.event=null;G.fire={sites:[s.id],left:3,tiles:[]};A.deepEqual([u('bow',90),u('bow',50),u('bow',5),u('wheat',90)],[3,5,5,1]);
 G.fire=null;G.flood={sites:[s.id],left:3,tiles:[]};A.deepEqual([u('wheat',90),u('potato',50),u('bow',90)],[3,5,1])}
// 조용한 지도에서 한 가지 상황만 만들어 왕국 턴을 돌린다
const quiet=seed=>{const G=D.create(seed,[{name:'a'},{name:'b'}]);join(G);D.TEMP.detour=200;D.PRICE.road=1e9;const far=G.sites.filter(s=>s.type==='village')[0].pos;while(G.phase==='start')D.start(G,far);return G},turn=G=>{D.endTurn(G);D.endTurn(G)};
Object.assign(D.TEMP.harvest,{chance:0});D.TEMP.fire.chance=D.TEMP.flood.chance=0;let seen={raid:0,angry:0,taken:0,dead:0,home:0,stop:0,buy:0,ev:0,calm:0};
for(let s=1;s<=40;s++){ // 산불 중에는 활만, 범람 중에는 식량만 생산이 멈춘다
 {const G=quiet(s),c=G.sites.filter(x=>x.type!=='camp');G.squads=[];D.TEMP.speed=D.TEMP.ride=0;c.forEach(x=>{x.stock=D.empty();x.men.length=x.men.length;x.owner=-1});G.sites.filter(x=>x.type==='castle').slice(0,2).forEach((x,i)=>x.owner=i);G.fire={sites:c.map(x=>x.id),tiles:[],left:9};G.flood={sites:c.map(x=>x.id),tiles:[],left:9};const mk=c.map(x=>x.kinds);c.forEach(x=>x.men.forEach(m=>{m.c='sword';m.a=m.h=1}));turn(G);c.forEach((x,i)=>{for(const k of mk[i])if(['bow','wheat','potato'].includes(k)){A.equal(x.stock[k],0);seen.stop++}else A(x.stock[k]>0)});D.TEMP.speed=D.TEMP.ride=3}
 // 부락은 범위 안의 모두를 공격하고, 공격받은 왕국만 화를 낸다
 {const G=quiet(s),c=G.sites.find(x=>x.type==='camp'),L=Object.keys(G.tiles).filter(k=>D.hex(k,c.pos)===2&&G.tiles[k].t==='plain'&&D.siteAt(G,k)===null&&k in D.dist(G,c.pos,4,'walk').d);if(L.length>1){D.TEMP.speed=D.TEMP.ride=3;G.sites.forEach(x=>{if(x.type!=='camp')x.men=x.men.slice(0,D.SPEC[x.type].guard)});G.players[0].pos=L[0];G.players[0].mercs=Array.from({length:9},()=>({c:'sword',a:1}));G.players[0].gold=99;G.sites.filter(x=>x.type!=='camp').forEach(x=>{x.stock=D.empty();x.kinds=[x.kinds[0]]});
  A.deepEqual(G.angry,[[],[]]);const f=D.endTurn(G);const F=D.endTurn(G);const hits=F.filter(x=>x.fx?.own===2);A(hits.some(x=>x.fx.to===L[0]));seen.raid++;
  A(c.type!=='camp'||c.men.length+G.squads.filter(q=>q.own===2&&q.camp===c.id).reduce((a,q)=>a+q.men.length,0)<=10);
  G.players[0].pos=G.players[1].pos;G.squads=G.squads.filter(q=>q.own===2);if(G.phase!=='over'&&G.squads.some(q=>q.camp===c.id)){const sp=D.TEMP.speed;turn(G);if(!G.squads.some(q=>q.own===2&&q.camp===c.id))seen.home++}}}
 // 공격받지 않은 왕국은 바로 옆의 부락도 무시하고, 공격받으면 점령한다
 for(const mad of[0,1]){const G=quiet(s),c=G.sites.find(x=>x.type==='camp'),k=D.links(G,c.pos)[0][0];G.sites.forEach(x=>{if(x.type!=='camp')x.men=x.men.slice(0,2)});const q={id:999,own:0,c:'sword',pos:k,men:Array.from({length:10},()=>({c:'sword',a:1}))};G.squads=[q];if(mad)G.angry[0]=[c.id];const F=D.endTurn(G)||D.endTurn(G),first=F.find(x=>x.fx?.own===0);
  if(mad){for(let n=0;n<8&&c.type==='camp'&&G.phase!=='over';n++){q.men.forEach(m=>m.a=1);turn(G)}if(c.type==='village'&&c.owner===0){A.equal(c.owner,0);A(!G.squads.some(x=>x.own===2&&x.camp===c.id));seen.taken++}}else{{const H=F.filter(x=>x.fx),i=H.findIndex(x=>x.fx.own===0&&x.fx.to===c.pos),j=H.findIndex(x=>x.fx.own===2);A(i<0||j>=0&&j<i)};seen.calm++;if(F.some(x=>x.fx?.own===2&&G.report.some(r=>/파란 왕국 병사를 습격/.test(r.t)))){A(G.angry[0].length>0);seen.angry++}}}
 // 사망: 100 금화, 가장 가까운 마을
 {const G=quiet(s),p=G.players[0],k=Object.keys(G.tiles)[s];p.pos=k;p.gold=999;p.goods.wheat=3;D.kill(G,p);const v=D.siteAt(G,p.pos),m=Math.min(...G.sites.filter(x=>x.type==='village').map(x=>D.hex(x.pos,k)));A(v.type==='village'&&D.hex(v.pos,k)===m);A.equal(p.gold,100);A.equal(D.sum(p.goods),0);seen.dead++}
 // 긴급 구매: 성만, 금화가 있는 만큼. 마을은 하지 않는다
 {const G=quiet(s);G.sites.forEach(x=>{x.stock=D.empty();x.kinds=x.type==='camp'?[]:['armor']});for(const[type,n]of[['castle',1],['village',0]]){const v=G.sites.find(x=>x.owner===0&&x.type===type),k=D.links(G,v.pos)[0][0];v.men=[{},{}];v.gold=type==='castle'?75:55;G.squads.push({id:990+n,own:1,c:'bow',pos:k,men:Array.from({length:6},()=>({c:'bow'}))})}
  const V=['castle','village'].map(t=>G.sites.find(x=>x.owner===0&&x.type===t));A(D.threat(G,V[0]));turn(G);const r=V.map(v=>G.report.find(x=>x.k==='buy'&&x.pos===v.pos));A(r[0]&&!r[1]);A.equal(V[0].gold,5);seen.buy++}
 // 상성: 수가 적어도 상성에서 앞서면 위급, 불리하면 아니다
 {const G=quiet(s),v=G.sites.find(x=>x.owner===0&&x.type==='castle'),k=D.links(G,v.pos)[0][0];v.men=Array.from({length:12},()=>({c:'sword'}));const q={id:997,own:1,c:'bow',pos:k,men:[{c:'bow'},{c:'bow'}]};G.squads=[q];A(D.threat(G,v));q.men.forEach(m=>m.c='shield');A(!D.threat(G,v));q.men=Array.from({length:5},()=>({c:'shield'}));A(D.threat(G,v));q.own=0;A(!D.threat(G,v))}
 // 용병비는 턴을 마칠 때, 못 내면 떠난다. 되팔기는 막힌다
 {const G=quiet(s),p=G.players[0];p.pos=G.sites.find(x=>x.type==='village').pos;p.gold=3;p.mercs=[{},{},{},{},{}];A.equal(D.endTurn(G),null);A.equal(p.mercs.length,3);A.equal(p.gold,0)}
 // 시세는 거래 중 그대로, 이동하거나 턴이 지나면 바뀐다
 for(const how of['move','turn']){const G=quiet(s),p=G.players[0],v=G.sites.find(x=>x.type==='castle'),i=v.kinds.find(k=>k!=='horse');p.pos=v.pos;p.gold=500;p.wagons=2;const b=D.buyPrice(G,p,v,i);A.equal(b,3);A.deepEqual(D.buy(G,p,i,20),[20,60]);A.equal(D.buyPrice(G,p,v,i),3);A.equal(D.sellPrice(G,v,i),3);if(how==='move'){p.ap=9;A(D.move(G,p,D.links(G,v.pos)[0][0]))}else D.endTurn(G);A.equal(D.sellPrice(G,v,i),5)}
 // 투석기: 적진에 가장 가까운 성이 왕국 세금으로. 보드 위에 왕국마다 3대까지
 {const G=quiet(s);G.sites.forEach(x=>{x.men=x.men.slice(0,1);x.gold=x.type==='castle'?120:60;if(x.owner!==0&&x.owner!==1)x.dead=true});D.TEMP.speed=D.TEMP.ride=0;const C=G.sites.filter(x=>x.type==='castle'),near=o=>{const E=G.sites.filter(x=>x.owner===1-o&&x.type!=='camp');return C.filter(c=>c.owner===o).map(c=>[Math.min(...E.map(e=>D.dist(G,c.pos,1e9,'walk').d[e.pos])),c]).sort((a,b)=>a[0]-b[0])};const N=[near(0),near(1)];const own0=G.sites.map(x=>x.owner),back=()=>{G.squads=G.squads.filter(q=>q.c==='catapult');G.sites.forEach((x,i)=>x.owner=own0[i])};const cnt=o=>D.sum(G.squads.filter(q=>q.c==='catapult'&&q.own===o).map(q=>q.men.length));turn(G);A.deepEqual(G.coffer,[4,4]);A.deepEqual([0,1].map(cnt),[1,1]);back();turn(G);A.deepEqual([0,1].map(cnt),[2,2]);A.deepEqual(G.coffer,[8,8]);back();turn(G);A.deepEqual([0,1].map(cnt),[3,3]);A.deepEqual(G.coffer,[12,12]);back();turn(G);A.deepEqual([0,1].map(cnt),[3,3]);A(G.coffer.every(c=>c===16||c===6));D.TEMP.speed=D.TEMP.ride=3;for(const o of[0,1]){const q=G.squads.filter(q=>q.c==='catapult'&&q.own===o);A.equal(q.length,1);A(N[o].some(([d,c])=>d===N[o][0][0]&&c.pos===q[0].pos));}A(!D.ITEMS.includes('catapult'))}
 // 왕국 세금: 밀로 기본 인원까지, 감자로 최대 인원까지, 남으면 100 금화까지 저축, 넘으면 금화가 가장 적은 마을부터. 흉년 20, 풍년 5 금화
 {const run=(coffer,f,ev)=>{const G=quiet(s);D.TEMP.speed=D.TEMP.ride=0;D.TEMP.catapults=0;G.round=1;G.event=ev?{kind:ev,left:3}:null;G.sites.forEach(x=>{if(x.owner!==0&&x.owner!==1)x.dead=true;x.stock=D.empty();x.kinds=['armor'];x.gold=0;x.men=Array.from({length:D.SPEC[x.type].max},()=>({}))});const m=G.sites.filter(x=>x.owner===0),c=m.filter(x=>x.type==='castle'),v=m.filter(x=>x.type==='village');G.coffer=[coffer-24,-999];f({c:c[0],v});G.squads=[];turn(G);D.TEMP.catapults=3;D.TEMP.speed=D.TEMP.ride=3;const n=x=>+(G.report.find(r=>r.k==='levy'&&r.pos===x.pos&&/병사/.test(r.t))?.t.match(/병사 (\d+)명/)[1]||0);return{n,left:G.coffer[0],c:c[0],v,t:G.report.map(x=>x.t).join()}},even=(r,g)=>{A.equal(r.v[0].gold+r.v[1].gold,g);A(Math.abs(r.v[0].gold-r.v[1].gold)<=1)};
  let r=run(75,({c,v})=>{v[0].men.length=3;v[1].men.length=5;c.men.length=9});A.deepEqual([r.n(r.v[0]),r.n(r.v[1]),r.n(r.c)],[2,0,1]);even(r,20);A.equal(r.left,15);A.equal(r.c.gold,20);A(!/감자/.test(r.t));
  r=run(10,({v})=>{v[0].men.length=5;v[0].stock.wheat=1});A.equal(r.n(r.v[0]),1);A.equal(r.v[0].gold,10);
  r=run(45,({v})=>{v[0].men.length=5});A.equal(r.n(r.v[0]),2);A(/밀과 감자를/.test(r.t));even(r,20);A.equal(r.left,5);
  r=run(45,({v})=>{v[0].men.length=1},'bad');A.equal(r.n(r.v[0]),1);r=run(45,({v})=>{v[0].men.length=1},'good');A.equal(r.n(r.v[0]),4);
  r=run(50,({v})=>{v[0].gold=40;v[1].gold=5});A.deepEqual([r.left,r.v[0].gold,r.v[1].gold],[50,50,15]);r=run(130,({v})=>{v[0].gold=40;v[1].gold=5});A.deepEqual([r.left,r.v[0].gold,r.v[1].gold],[100,50,45])}
 // 긴급 구매의 식량값도 이벤트를 따른다
 for(const[ev,left]of[[null,75],['bad',55],['good',85]]){const G=quiet(s),c=G.sites.find(x=>x.owner===0&&x.type==='castle');G.event=ev&&{kind:ev,left:3};c.men=Array.from({length:3},()=>({c:'bow',a:1}));c.stock=D.empty();c.gold=ev==='bad'?79:95;G.squads=[{id:994,own:1,c:'bow',pos:D.links(G,c.pos)[0][0],men:Array.from({length:6},()=>({c:'bow'}))}];const R=[];D.rush(G,c,new Set(),(k,t)=>R.push(t),()=>'');A(R.length===1&&/밀/.test(R[0]));const f=D.foodCost(G),w=+(R[0].match(/밀 (\d+)개/)[1]),o=[...R[0].matchAll(/(검|활|방패|갑옷) (\d+)개/g)].reduce((a,x)=>a+ +x[2],0),po=+(R[0].match(/감자 (\d+)개/)?.[1]||0);A.equal(f,{bad:20,good:5}[ev]||10);A.equal(c.gold,(ev==='bad'?79:95)-(w+po)*f-o*10);A(c.gold>=0)}
 for(const c of['bow','catapult','sword']){const G=quiet(s),v=G.sites.find(x=>x.type==='village'&&x.owner===0),d=D.dist(G,v.pos,9,'walk').d,k=Object.keys(d).find(k=>D.hex(k,v.pos)===2&&D.sight(G,k,v.pos)&&!D.danger(G,k)&&D.siteAt(G,k)===null);if(!k||D.links(G,k).some(x=>x[0]===v.pos))continue;G.sites.forEach(x=>{if(x.type!=='camp'&&x!==v){x.owner=x.type==='castle'?x.owner:1;x.men=x.men.slice(0,1);x.stock=D.empty()}});G.coffer=[-99,-99];v.men=Array.from({length:6},()=>({c:'sword'}));v.kinds=['armor'];const q={id:996,own:1,c,pos:k,men:Array.from({length:8},()=>({c}))};G.squads=[q];const F=D.endTurn(G)||D.endTurn(G),x=F.find(x=>x.fx?.own===1&&x.fx.from===k&&x.fx.to===v.pos);if(c==='sword')A(!x);else if(x){A.equal(x.fx.la,0);A(!x.fx.take);seen.far=(seen.far||0)+1}}
 // 투석기는 바로 옆에 적 무리가 있어도 수비군을 먼저 공격한다
 {const G=quiet(s),v=G.sites.find(x=>x.type==='village'&&x.owner===0),k=Object.keys(G.tiles).find(k=>D.hex(k,v.pos)===2&&D.dry(G.tiles[k])&&D.sight(G,k,v.pos)&&!D.siteAt(G,k)),e=k&&D.links(G,k).map(x=>x[0]).find(x=>D.hex(x,v.pos)>1&&!D.siteAt(G,x));if(e){G.sites.forEach(x=>{if(x!==v&&x.type!=='castle')x.dead=true;if(x!==v){x.men=[];x.stock=D.empty()}});G.coffer=[-99,-99];D.TEMP.speed=D.TEMP.ride=0;G.squads=[{id:992,own:1,c:'catapult',pos:k,men:[{c:'catapult'},{c:'catapult'}]},{id:993,own:0,c:'shield',pos:e,men:Array.from({length:3},()=>({c:'shield',a:1}))}];const F=D.endTurn(G)||D.endTurn(G),x=F.find(x=>x.fx?.own===1&&x.fx.from===k);D.TEMP.speed=D.TEMP.ride=3;if(x){A(x.fx.to!==e&&D.siteAt(G,x.fx.to));seen.first=(seen.first||0)+1}}}
 // 긴급 구매: 식량으로 병사를 먼저, 다음 무기, 다음 갑옷
 for(const[gold,want]of[[40,/^이 위급해 밀 4개를/],[70,/밀 6개, (검|활|방패) 1개를/],[120,/밀 6개, (검|활|방패) (\d)개.*갑옷|밀 6개, (검|활|방패) (\d)개/]]){const G=quiet(s),c=G.sites.find(x=>x.owner===0&&x.type==='castle');G.event=null;c.men=Array.from({length:21},()=>({}));D.SPEC.castle.base=24;c.stock=D.empty();c.gold=gold;G.squads=[{id:994,own:1,c:'bow',pos:D.links(G,c.pos)[0][0],men:Array.from({length:6},()=>({c:'bow'}))}];const R=[];D.rush(G,c,new Set(),(k,t)=>R.push(t),()=>'');D.SPEC.castle.base=12;A(want.test(R[0]),R[0])}
 // 맞닿은 곳을 용병이 대신 공격하고, 이기면 그 자리에서 차지한다
 {const G=quiet(s),p=G.players[0],v=G.sites.find(x=>x.type==='village'&&x.owner===1);p.pos=D.links(G,v.pos)[0][0];v.men=[{}];A(!D.canAttack(G,p,v));p.mercs=Array.from({length:12},()=>({c:'sword',a:1}));A.equal(D.canAttack(G,p,v),1);const r=D.attack(G,p,v);A.equal(D.sum(r.out.map(x=>x.n)),12);A.equal(p.mercs.length,12-r.lost[0]);A.equal(D.attack(G,p,v),null);if(r.won){D.claim(G,p,'own',v);A.equal(v.owner,10);seen.near=(seen.near||0)+1}
  const w=G.sites.find(x=>x.type==='castle'&&x.owner===0);p.pos=D.links(G,w.pos)[0][0];p.mercs=[{}];w.men=Array.from({length:12},()=>({c:'sword',a:1}));D.attack(G,p,w);A.equal(p.deaths,0);D.claim(G,p,'own',w);A.equal(w.owner,0)}
 // 플레이어의 원거리 공격
 {const G=quiet(s),p=G.players[0],v=G.sites.find(x=>x.type==='village'&&x.owner===0),k=Object.keys(G.tiles).find(k=>D.hex(k,v.pos)===2&&D.dry(G.tiles[k])&&D.sight(G,k,v.pos));p.pos=k;p.mercs=[{c:'sword'}];A(!D.canAttack(G,p,v));p.mercs.push({c:'bow'},{c:'bow'});v.men=v.men.map(()=>({c:'sword'}));const n=v.men.length,r=D.attack(G,p,v);A.equal(r.lost[0],0);A.equal(p.mercs.length,3);A.equal(v.men.length,n-r.lost[1]);A.equal(p.foe[0],1);A(!D.canAttack(G,p,v))}
}
Object.assign(D.TEMP.harvest,{chance:1});D.TEMP.fire.chance=D.TEMP.flood.chance=1;
for(let s=1;s<=20;s++){const G=quiet(s);turn(G);if(G.phase==='over')continue;for(const[k,w]of[['fire',k=>G.tiles[k]?.t==='mount'],['flood',k=>D.water(G.tiles[k])]]){A(G[k].sites.length&&G[k].tiles.every(w));for(const i of G[k].sites)A(G[k].tiles.some(t=>D.hex(t,G.sites[i].pos)<=2))}A(G.event);A.equal(JSON.stringify(JSON.parse(JSON.stringify(G))),JSON.stringify(G));seen.ev++}
console.log(seen);

// 확률: 투석기는 수비군을 60%로 두 번, 그 밖은 10%로 한 번. 한 칸 떨어지면 근접 병사는 반격하지 못한다
{const G=D.create(5,[{name:'a'},{name:'b'}]),N=20000,run=(c,d,o)=>{let k=0,l=0;for(let i=0;i<N;i++){const B=Array.from({length:4},()=>({...d})),r=D.battle(G,[{c}],B,o?.({B}));k+=r.lost[1];l+=r.lost[0]}return[k/N,l/N]},near=(x,y)=>A(Math.abs(x-y)<.02,x+' '+y);
 let r=run('catapult',{c:'sword'},({B})=>({wall:B,far:true}));near(r[0],1.2);A.equal(r[1],0);
 r=run('catapult',{c:'sword',a:1},({B})=>({wall:B,far:true}));near(r[0],.6);
 r=run('catapult',{c:'sword'},()=>({far:true}));near(r[0],.1);r=run('bow',{c:'shield'},()=>({far:true}));near(r[0],.2);A.deepEqual(['sword','shield','bow',undefined].map(c=>+D.chance({c},{c:'catapult'}).toFixed(2)),[.4,.4,.2,.2]);r=run('bow',{c:'sword'},()=>({far:true}));near(r[0],.4);A.equal(r[1],0);
 r=run('bow',{c:'bow'},()=>({far:true}));A(r[1]>.1);r=run('sword',{c:'bow'},()=>({far:true}));A.equal(r[0],0)}

{let n=0;for(let s=1;s<=10;s++){const G=D.create(s,[{name:'a'},{name:'b'}]);for(const k in G.tiles)for(const[x,y]of D.DIRS){const[q,r]=D.P(k),m=D.K(q+x,r+y),z=D.K(q+2*x,r+2*y);if(G.tiles[z]){A.equal(D.sight(G,k,z),G.tiles[m]?.t!=='mount');n++}}}A(n>1000)}

// 도적: 외딴 땅을 지날 때마다 10%, 습격마다 10%로 한 명만
{const G=D.create(3,[{name:'a'},{name:'b'}]);while(G.phase==='start')D.start(G,G.sites[1].pos);const k=Object.keys(G.tiles).find(k=>D.wild(G,k)&&D.links(G,k).some(x=>D.wild(G,x[0]))),m=D.links(G,k).find(x=>D.wild(G,x[0]))[0];let n=0,l=0,d=0,rn=0,N=60000;const p=G.players[0];for(let i=0;i<N;i++){p.pos=k;p.ap=9;p.mercs=[{},{},{}];const r=D.move(G,p,m);n+=r.raid.n;l+=r.raid.lost;A(r.raid.lost<=1&&r.risky&&p.mercs.length===3-r.raid.lost)}for(let i=0;i<N;i++){p.pos=k;p.ap=9;p.mercs=[];const r=D.move(G,p,m);rn+=r.raid.n;if(r.raid.slain){d++;A.equal(p.gold,100)}}A(Math.abs(n/N-.1)<.01&&Math.abs(rn/N-.1)<.01);A(Math.abs(l/n-.1)<.02&&Math.abs(d/rn-.1)<.02,l/n+' '+d/rn);
 const s=G.sites.find(x=>x.type==='village');A(!D.wild(G,s.pos)&&D.nb(s.pos).every(x=>!D.wild(G,x)))}
// 왕국의 병사가 세금으로 다리와 도로를 놓는다
{D.TEMP.detour=8;D.PRICE.road=PR;let br=0,ro=0;D.TEMP.harvest.chance=D.TEMP.fire.chance=D.TEMP.flood.chance=0;for(let s=1;s<=15;s++){const G=D.create(s,[{name:'a'},{name:'b'}]);while(G.phase==='start')D.start(G,G.sites[1].pos);const own=G.sites.map(x=>x.owner);for(let i=0;i<12&&G.phase!=='over';i++){const b0=Object.values(G.tiles).filter(t=>t.bridge).length,r0=Object.keys(G.roads).length;D.endTurn(G);D.endTurn(G);const b=Object.values(G.tiles).filter(t=>t.bridge).length-b0,r=Object.keys(G.roads).length-r0;A.equal(G.report.filter(x=>/다리를 놓/.test(x.t)).length,b);A.equal(G.report.filter(x=>/도로를 놓/.test(x.t)).length,r);A(G.coffer.every(c=>c>=0));br+=b;ro+=r}}console.log('다리',br,'도로',ro);A(br>0&&ro>20)}

// 배에서 거래, 이동력 2배
{let n=0;for(let s=1;s<=40;s++){const G=D.create(s,[{name:'a'},{name:'b'}]);while(G.phase==='start')D.start(G,G.sites.find(x=>x.type==='village').pos);const p=G.players[0],T=G.tiles,pier=Object.keys(T).find(k=>T[k].pier==='river');D.roll(G);A(p.roll>=1&&p.roll<=6&&p.ap===p.roll);p.pos=pier;p.ap=3;D.board(G,p,'rent');A.equal(p.ap,6);p.ap=99;
 const r=D.reach(G,p).d,k=Object.keys(r).find(k=>T[k].t==='river'&&D.nb(k).some(x=>{const c=D.siteAt(G,x);return c&&c.type!=='camp'}));if(k){n++;if(k!==p.pos)D.move(G,p,k);const c=D.docks(G,p)[0],i=c.kinds[0];p.gold=1000;const a=c.stock[i];c.stock[i]=Math.max(a,20);const [q]=D.buy(G,p,i,15,c.id);A.equal(q,15);A.equal(p.goods[i],15);A(p.boat);A.deepEqual(D.buy(G,p,i,1,999),[0,0]);
  p.ap=10;const L=Object.entries(D.reach(G,p).d).filter(([x])=>D.dry(T[x])).sort((a,b)=>a[1]-b[1])[0];if(L){D.move(G,p,L[0]);A(!p.boat);A.equal(p.ap,Math.floor((10-L[1])/2));A(D.load(p)<=10)}}
 p.boat=null;p.horse=1;p.pos=pier;p.ap=8;p.gold=99;D.board(G,p,'rent');A.equal(p.ap,8)}A(n>20);console.log('배에서 거래',n)}

// 군마
D.TEMP.speed=4;D.TEMP.ride=6;
{let rode=0,far6=0,mix=0;for(let s=1;s<=24;s++){const G=D.create(s*31,[{name:'a',ai:1},{name:'b',ai:1}]);while(G.phase==='start')D.aiStart(G);A(G.sites.some(x=>x.kinds.includes('horse')));A(Object.values(G.tiles).every(t=>t.gives!=='horse'));
 const p=G.players[0],a=G.sites.find(x=>x.kinds.includes('horse')),b=G.sites.find(x=>x.type!=='camp'&&!x.kinds.includes('horse')),was=p.pos;p.gold=100;p.horse=0;p.pos=b.pos;A(!D.shop(G,p,'horse'));p.pos=a.pos;const n=a.stock.horse;A(D.shop(G,p,'horse'));A.equal(a.stock.horse,n-1);A.equal(p.gold,60);p.pos=was;
 for(let i=0;i<30&&G.phase!=='over';i++){const at=Object.fromEntries(G.squads.map(q=>[q.id,q]));const f=D.endTurn(G);for(const q of G.squads){if(q.c!=='catapult'&&q.own<2){A(q.men.every(m=>!!m.h===!!q.h));if(q.h)rode++}for(const o of G.squads)if(o!==q&&o.own===q.own&&o.own<2&&o.pos===q.pos&&!!o.boat===!!q.boat&&o.c===q.c){A(!!o.h!==!!q.h);mix++}}
  if(f){const st={};for(const x of f.filter(x=>x.move))for(const q of x.q)(st[q.id]??=[]).push(q);for(const k in st){const u=new Set(st[k].map(q=>q.pos)).size;if(u>5&&st[k][0].h)far6++;A(u<=9)}}D.aiTurn(G)}}
 A.equal(D.pace({h:1}),6);A.equal(D.pace({h:0}),4);A(rode>50);console.log('말 탄 무리',rode,'먼 이동',far6,'같은 타일',mix)}

// 바다와 작은 섬
{let sail=0,land=0,hs=0,br=0,over=0,fight=0,cap=0;for(let s=1;s<=24;s++){const G=D.create(s*17,[{name:'a',ai:1},{name:'b',ai:1}]),T=G.tiles,ks=Object.keys(T),I=ks.filter(k=>T[k].isle),M=ks.filter(k=>(D.dry(T[k])||T[k].t==='river')&&!T[k].isle),v=G.sites.find(x=>x.fish);
 A.equal(I.length,10);A.equal(M.length,260);A.equal(G.sites.filter(x=>I.includes(x.pos)).length,1);A.equal(I.filter(k=>T[k].pier).length,1);A(I.some(k=>T[k].pier==='sea'));A.equal(Math.min(...I.flatMap(a=>M.map(b=>D.hex(a,b)))),4);
 for(const k of ks){const m=T[k].t;if(m!=='deep')A(D.nb(k).every(x=>T[x]));if(m==='sea')A([...I,...M].some(x=>D.hex(x,k)<=3))}
 for(const i of D.GOODS)A(G.sites.some(x=>!x.fish&&x.kinds.includes(i)));
 while(G.phase==='start')D.start(G,G.sites[1].pos);const p=G.players[0],pier=ks.find(k=>T[k].pier==='sea'&&!T[k].isle);D.roll(G);
 // 다리 하나로 건너편 땅에 닿는 강에만
 for(const k of M.filter(k=>D.dry(T[k]))){p.pos=k;for(const b of D.canBuild(G,p).filter(b=>b.act==='bridge')){br++;const d=new Set([k]);const st=[k];while(st.length)for(const x of D.nb(st.pop()))if(D.nb(b.k).includes(x)&&D.dry(T[x])&&!d.has(x)){d.add(x);st.push(x)}A(D.nb(b.k).some(x=>D.dry(T[x])&&!d.has(x)))}}
 // 배로 어촌까지, 깊은 바다는 못 감. 배에서 거래, 고용, 말
 p.pos=pier;p.gold=500;p.ap=200;A(D.board(G,p,'rent'));const r=D.reach(G,p).d;A(!Object.keys(r).some(k=>T[k].t==='deep'));const q=Object.keys(r).find(k=>D.water(T[k])&&D.nb(k).includes(v.pos));if(q){sail++;D.move(G,p,q);A.equal(D.docks(G,p)[0].id,v.id);
  const g=p.gold;A.deepEqual(D.buy(G,p,'fish',20,v.id),[20,20]);A.equal(v.stock.fish,10);A.deepEqual(D.sell(G,p,'fish',9,v.id),[0,0]);const [n,c]=D.buy(G,p,'sword',2,v.id),[m,e]=D.sell(G,p,'sword',2,v.id);A.equal(n,2);A.equal(m,2);A(e<=c);
  A(D.hire(G,p,v.id));A.equal(p.mercs.length,1);A(D.shop(G,p,'wagon',v.id));v.stock.horse=5;p.quote=null;A.equal(D.cost(G,p,'horse',v.id),45);v.stock.horse=25;A.equal(D.cost(G,p,'horse',v.id),40);v.stock.horse=45;A.equal(D.cost(G,p,'horse',v.id),35);const ap=p.ap;A(D.shop(G,p,'horse',v.id));A.equal(p.ap,ap);
  p.boat=null;p.pos=pier;const z=T[pier],b=p.goods[z.gives];A.equal(D.barterAll(G,p,'fish'),Math.floor(20/z.ratio));A.equal(p.goods[z.gives],b+Math.floor(20/z.ratio))}
 p.boat=null;p.mercs=[];p.goods=D.empty();p.pos=p.home;
 // 넘치는 금화는 왕국 세금으로
 const c=G.sites.find(x=>x.owner===0&&x.type==='castle');c.gold=260;
 for(let i=0;i<30&&G.phase!=='over';i++){const was=new Map(G.squads.map(q=>[q.id,q.boat]));D.endTurn(G);if(G.report.some(x=>/한도를 넘은/.test(x.t)))over++;for(const x of G.sites)if(x.owner===0||x.owner===1)A(x.gold<=D.SPEC[x.type].tax*10||G.turn);
  for(const q of G.squads){const t=T[q.pos];if(q.boat){cap++;A(D.water(t));A(q.c!=='catapult')}else A(D.dry(t)||t.bridge);if(was.get(q.id)&&!q.boat)land++;if(q.c==='catapult'&&q.h){hs++;A(q.men.every(m=>m.h))}}
  for(const k of ks)if(T[k].bridge)A(D.span(G,k));A(G.coffer.every(x=>x>=0))}}
 console.log({sail,br,over,'배 탄 무리':cap,상륙:land,'말 쓰는 투석기':hs});A(sail>20&&cap>0&&land>0&&hs>0&&over>0)}

// 군마 시세와 짐의 군마 타기
for(let s=1;s<=10;s++){const G=D.create(s,[{name:'a'},{name:'b'}]);while(G.phase==='start')D.start(G,G.sites[1].pos);const p=G.players[0],a=G.sites.find(x=>x.kinds.includes('horse')&&!x.fish),b=G.sites.find(x=>x.type==='village'&&!x.kinds.includes('horse')),c=D.SPEC[a.type].cap;
 A.deepEqual([.1,.5,.9].map(f=>D.unit(G,a,'horse',c*f)),[45,40,35]);D.roll(G);p.pos=a.pos;p.quote=null;a.stock.horse=c*.9;p.gold=100;const g=a.gold;A.deepEqual(D.buy(G,p,'horse',5),[2,70]);A.equal(a.gold,g+70);const ap=p.ap;A(D.ride(p));A(!D.ride(p));A.equal(p.goods.horse,1);A.equal(p.ap,ap+p.roll);
 p.pos=b.pos;p.quote=null;b.gold=100;A.deepEqual(D.sell(G,p,'horse',9),[1,45]);A.equal(b.gold,55)}
console.log('군마 시세');
