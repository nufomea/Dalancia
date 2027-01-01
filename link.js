/* 링크만으로 함께 하기: 공개 MQTT 중계 서버 두 곳에 동시에 연결한다. 내용은 링크 속 열쇠로 암호화한다 */
window.LINK=(()=>{
 const BROKERS=window.__brokers||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
 const code=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x&31]).join('');
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),peer=code(12),dead=10000;
 let secret=(location.hash.match(/r=([a-z0-9]{20,40})/)||[])[1]||'',key,base,cs=[],P=new Map(),my={},c=0,cur=null,snap=[],onp=[],list=[],beat,due,chain=Promise.resolve(),told=false,onstat=()=>{};
 const up=()=>cs.some(x=>x.connected),sha=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 async function seal(o){ const iv=crypto.getRandomValues(new Uint8Array(12)),b=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(o)))),r=new Uint8Array(12+b.length);r.set(iv);r.set(b,12);return r; }
 const unseal=async b=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))));
 const newer=(a,b)=>!b||a.gid>b.gid||a.gid===b.gid&&a.n>b.n;
 const view=d=>({exists:!!d,data:()=>structuredClone(d),metadata:{fromCache:false}}),tell=()=>{told=true;snap.forEach(f=>f(view(cur)))};
 function crowd(){ const t=Date.now();for(const [k,x] of P)if(t-x.at>dead)P.delete(k);list=[{peer,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:my},...[...P].map(([k,x])=>({peer:k,by:null,isMe:false,sameTab:false,kind:'viewer',guest:true,presence:x.p}))];if(!due)due=setTimeout(()=>{due=0;onp.forEach(f=>f({peers:list}))},0); }
 async function here(bye){ if(!key)return;const m={i:peer,c:++c,p:my,bye};const b=await seal(m);for(const x of cs)if(x.connected)x.publish(base+'/p',b,{qos:0}); }
 async function state(x){ if(!cur)return;const b=await seal(cur);for(const y of x?[x]:cs)if(y.connected)y.publish(base+'/s',b,{qos:1,retain:true,properties:{messageExpiryInterval:172800}}); }
 function got(t,b){ chain=chain.then(async()=>{let m;try{m=await unseal(new Uint8Array(b))}catch{return}
   if(t.endsWith('/s')){if(m&&Number.isFinite(m.gid)&&Number.isFinite(m.n)&&newer(m,cur)){cur=m;tell()}return}
   if(!m||typeof m.i!=='string'||m.i===peer)return;const o=P.get(m.i);if(o&&o.c>=m.c)return;if(m.bye)P.delete(m.i);else P.set(m.i,{c:m.c,p:m.p&&typeof m.p==='object'?m.p:{},at:Date.now()});crowd();if(!o&&!m.bye)here()}); }
 async function join(){ if(!window.mqtt)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='mqtt.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const h=[...new Uint8Array(await sha('room:'+secret))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,32);key=await crypto.subtle.importKey('raw',await sha('key:'+secret),'AES-GCM',false,['encrypt','decrypt']);base='dalancia/'+h;
  cs=BROKERS.map(u=>{const x=mqtt.connect(u,{protocolVersion:5,clean:true,reconnectPeriod:2000,connectTimeout:8000,keepalive:30,queueQoSZero:false});
   x.on('connect',()=>{onstat(up());x.subscribe({[base+'/s']:{qos:1},[base+'/p']:{qos:0}},()=>{here();setTimeout(()=>{if(cur&&cur.host===my.dev)state(x)},1500)})});x.on('message',got);x.on('close',()=>onstat(up()));x.on('error',()=>{});return x});
  beat=setInterval(()=>{here();crowd()},3000);crowd();
  (async()=>{for(let i=0;i<60&&!up();i++)await wait(200);await wait(2000);while(!up()){onstat(false);await wait(1000)}if(!told)tell()})(); }
 addEventListener('pagehide',()=>{here(true)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)for(const x of cs)if(!x.connected)x.reconnect();if(!document.hidden)here()});
 addEventListener('hashchange',()=>{if(/r=[a-z0-9]{20}/.test(location.hash)&&!location.hash.includes(secret||'-'))location.reload()});
 const room={presence:async p=>{my={...my};for(const k in p)p[k]===null?delete my[k]:my[k]=p[k];crowd();await here()},peers:()=>list,onPeers:f=>{onp.push(f);if(list.length)f({peers:list})}};
 const user={isOwner:async()=>true,id:async()=>''};
 const db={doc:()=>({set:async d=>{if(newer(d,cur)||d.gid===cur.gid&&d.n===cur.n)cur=d;if(!up())throw Error('offline');await state()},onSnapshot:f=>{snap.push(f);if(told)f(view(cur))}})};
 return {link:true,get on(){return !!secret},status:f=>{onstat=f},url:()=>location.href.split('#')[0]+'#r='+secret,
  async create(){ secret=code(24);history.replaceState(null,'','#r='+secret);told=true;await join();for(let i=0;i<60&&!up();i++)await wait(200);if(!up()){this.close();throw Error('offline')} },
  use:async n=>{if(n==='room'&&!key)await join();return {room,user,db}[n]},
  async close(){ await here(true);const old=cs;cs=[];clearInterval(beat);setTimeout(()=>old.forEach(x=>x.end()),800);secret='';key=null;cur=null;told=false;P.clear();list=[];snap=[];onp=[];history.replaceState(null,'',location.pathname+location.search) } };
})();
