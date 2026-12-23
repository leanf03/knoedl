// Eigenständige App: Speicher am Handy (IndexedDB), KI mit eigenem Schlüssel, Barcode, Erinnerungen, Sicherung.
// Stellt dieselbe Schnittstelle bereit wie die Claude-Version, darum läuft app.js unverändert auf beiden.
{
const N=window.KNN||null,DB='knoedl';let kv={};
const idb=new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('kv')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await idb;return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no({code:'unavailable',message:String(t.error)})})};
const all=async()=>{const d=await idb;return new Promise((ok,no)=>{const o={},r=d.transaction('docs').objectStore('docs').openCursor();r.onsuccess=()=>{const c=r.result;if(c){o[c.key]=c.value;c.continue()}else ok(o)};r.onerror=()=>no(r.error)})};
const BK='knoedl-sicherung.json';
/* Start: gespeicherte Einstellungen laden; ist die Datenbank leer, aus der automatischen Sicherung wiederherstellen */
const boot=(async()=>{for(const k of['key','model'])kv[k]=await tx('kv','readonly',s=>s.get(k));
 if(N){try{const n=await tx('docs','readonly',s=>s.count());if(!n){const f=await N.Filesystem.readFile({path:BK,directory:N.Directory.Documents,encoding:N.Encoding.UTF8});const o=JSON.parse(f.data);if(o?.docs)await tx('docs','readwrite',s=>{for(const k in o.docs)s.put(o.docs[k],k)})}}catch{}}
 try{await navigator.storage?.persist?.()}catch{}})();
let bt=null;const backup=()=>{if(!N)return;clearTimeout(bt);bt=setTimeout(async()=>{try{const d=await all();for(const k in d)if(k.startsWith('story-'))delete d[k];await N.Filesystem.writeFile({path:BK,directory:N.Directory.Documents,encoding:N.Encoding.UTF8,data:JSON.stringify({app:'knoedl',v:1,ts:Date.now(),docs:d})})}catch{}},2500)};
const strip=p=>p.replace(/^data\/users\/[^/]+\//,''),L={};
const snap=(k,v)=>({id:k,exists:v!=null,data:()=>v,metadata:{fromCache:false,hasPendingWrites:false}});
const fire=(k,v)=>(L[k]||[]).forEach(f=>f(snap(k,v)));
const doc=p=>{const k=strip(p);return{id:k,path:p,async get(){await boot;return snap(k,await tx('docs','readonly',s=>s.get(k)))},async set(v){await boot;const c=JSON.parse(JSON.stringify(v));await tx('docs','readwrite',s=>s.put(c,k));fire(k,c);backup()},async delete(){await tx('docs','readwrite',s=>s.delete(k));fire(k,null);backup()},
 onSnapshot(f,e){(L[k]=L[k]||[]).push(f);this.get().then(f,e);return()=>{L[k]=L[k].filter(x=>x!==f)}}}};
const coll=()=>({limit(){return this},async get(){await boot;const d=await all(),l=Object.keys(d).map(k=>snap(k,d[k]));return{docs:l,size:l.length,empty:!l.length}}});

/* KI: direkt mit dem eigenen Schlüssel */
const H=()=>({'x-api-key':kv.key,'anthropic-version':'2026-10-21','content-type':'application/json','anthropic-dangerous-direct-browser-access':'true'});
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
const err=async r=>{let m='';try{m=(await r.json()).error?.message||''}catch{}return{code:/credit balance|billing/i.test(m)?'no_credit':r.status===401||r.status===403?'bad_key':r.status===429?'rate_limited':r.status===413?'image_rejected':r.status===400||r.status===404?'invalid_request':'upstream_error',message:m}};
async function ask(text,o={}){await boot;if(!kv.key)throw{code:'no_key',message:''};if(navigator.onLine===false)throw{code:'offline',message:''};
 const c=[];for(const i of[].concat(o.images||[]))c.push({type:'image',source:{type:'base64',media_type:i.type||'image/jpeg',data:await b64(i)}});c.push({type:'text',text});
 const ms=[{role:'user',content:c}];let out='';
 for(let n=0;n<4;n++){let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:H(),signal:o.signal,body:JSON.stringify({model:kv.model||'claude-sonnet-5-6',max_tokens:12000,messages:ms,...(o.webSearch?{tools:[{type:'web_search_20250305',name:'web_search',max_uses:4,user_location:{type:'approximate',country:'AT',timezone:'Europe/Vienna'}}]}:{})})})}catch(e){throw{code:o.signal?.aborted?'cancelled':'offline',message:String(e)}}
  if(!r.ok)throw await err(r);const j=await r.json().catch(()=>{throw{code:o.signal?.aborted?'cancelled':'upstream_error',message:''}});
  out+=(j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
  if(j.stop_reason==='pause_turn'){ms.push({role:'assistant',content:j.content});continue}
  if(j.stop_reason==='refusal')throw{code:'refused',message:''};if(!out.trim())throw{code:'empty_completion',message:''};return{text:out,truncated:j.stop_reason==='max_tokens'}}
 throw{code:'upstream_error',message:'zu viele Schritte'}}
function parse(t){const tr=[t,(t.match(/```(?:json)?\s*([\s\S]*?)```/)||[])[1]];for(const[a,b]of[['{','}'],['[',']']]){const i=t.indexOf(a),j=t.lastIndexOf(b);if(i>=0&&j>i)tr.push(t.slice(i,j+1))}
 // Beginnt die Antwort mit einer Liste, zuerst die Liste versuchen
 const i=t.indexOf('['),k=t.indexOf('{');if(i>=0&&(k<0||i<k))tr.splice(2,0,t.slice(i,t.lastIndexOf(']')+1));
 for(const x of tr)if(x)try{return JSON.parse(x)}catch{}throw{code:'invalid_json',message:'',text:t}}
const sample=(t,o)=>ask(t,o);sample.json=async(t,o)=>{const r=await ask(t,o);if(r.truncated)throw{code:'invalid_json',text:r.text,message:''};return parse(r.text)};sample.limits=async()=>({maxPromptBytes:262144,images:{maxCount:5},webSearch:true});
window.claude={use:async n=>{await boot;return{db:{doc,collection:coll},user:{id:async()=>'ich'},sample}[n]||null}};

/* Barcode: Kamera oder Zahl, Daten von Open Food Facts */
let zx=null;const lib=()=>window.ZXing?Promise.resolve():zx=zx||new Promise((ok,no)=>{const s=document.createElement('script');s.src='zxing.js';s.onload=ok;s.onerror=()=>{zx=null;no()};document.head.append(s)});
const ean=c=>{if(!/^(\d{8}|\d{12,14})$/.test(c))return false;const d=[...c].map(Number),k=d.pop();return(10-d.reverse().reduce((a,x,i)=>a+x*(i%2?1:3),0)%10)%10===k};
async function scan(video,found){let on=true,rd=null,st=null;const hit=c=>{if(on&&ean(c)){stop();found(c)}};
 const stop=()=>{on=false;try{rd?.reset()}catch{}st?.getTracks().forEach(t=>t.stop())};
 st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}});if(!on){st.getTracks().forEach(t=>t.stop());return stop}
 video.srcObject=st;video.setAttribute('playsinline','');video.muted=true;await video.play();await lib();const Z=window.ZXing,h=new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A]],[Z.DecodeHintType.TRY_HARDER,true]]),cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true}),mr=new Z.MultiFormatReader();mr.setHints(h);
 const tick=()=>{if(!on)return;const w=video.videoWidth,hh=video.videoHeight;if(w){cv.width=Math.min(w,1280);cv.height=Math.round(hh*cv.width/w*.6);cx.drawImage(video,0,hh*.2,w,hh*.6,0,0,cv.width,cv.height);try{const s=new Z.HTMLCanvasElementLuminanceSource(cv);hit(mr.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(s))).getText())}catch{}}setTimeout(tick,140)};tick();return stop}
async function product(c){await boot;const k='p'+c,o=await tx('kv','readonly',s=>s.get(k));if(o)return o;let r;try{r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=product_name,product_name_de,brands,nutriments,serving_quantity&app_name=Knoedl`)}catch{throw{code:'offline'}}
 if(r.status===404)return null;if(!r.ok)throw{code:'upstream_error'};const j=await r.json(),p=j.product,n=p?.nutriments;if(!p||!n||n['proteins_100g']==null&&n['energy-kcal_100g']==null)return null;
 const v=x=>Number(n[x+'_100g'])||0,out={n:[p.product_name_de||p.product_name||'Produkt',p.brands?.split(',')[0]].filter(Boolean).join(', ').slice(0,80),g:Math.round(Number(p.serving_quantity))||100,raw:{kcal:n['energy-kcal_100g']!=null?v('energy-kcal'):v('energy')/4.184,protein:v('proteins'),carbs:v('carbohydrates'),sugar:v('sugars'),fat:v('fat'),fiber:v('fiber'),sodium_mg:(n['sodium_100g']!=null?v('sodium'):v('salt')/2.5)*1000}};
 await tx('kv','readwrite',s=>s.put(out,k));return out}

/* Erinnerungen und iPhone-Extras */
let nt=null;
const notes=N&&{async ask(){const p=await N.LocalNotifications.requestPermissions();return p.display==='granted'},
 plan(list){clearTimeout(nt);nt=setTimeout(async()=>{try{if((await N.LocalNotifications.checkPermissions()).display!=='granted')return;const old=(await N.LocalNotifications.getPending()).notifications.filter(x=>x.id>=100);if(old.length)await N.LocalNotifications.cancel({notifications:old.map(x=>({id:x.id}))});const l=list.filter(x=>x.at>Date.now()+3000).slice(0,50).map((x,i)=>({id:100+i,title:x.title,body:x.body,schedule:{at:new Date(x.at),allowWhileIdle:true}}));if(l.length)await N.LocalNotifications.schedule({notifications:l})}catch(e){console.warn(e)}},1200)}};
window.KN={native:!!N,installed:!!N||matchMedia('(display-mode:standalone)').matches||navigator.standalone===true,key:()=>kv.key||'',model:()=>kv.model||'claude-sonnet-5-6',
 async setKey(k,m){await tx('kv','readwrite',s=>{k?s.put(k,'key'):s.delete('key');s.put(m,'model')});kv.key=k;kv.model=m},
 async testKey(k){let r;try{r=await fetch('https://api.anthropic.com/v1/models?limit=1',{headers:{...H(),'x-api-key':k}})}catch{throw{code:'offline'}}if(!r.ok)throw await err(r)},
 scan,product,ean,notes,
 buzz(t){if(!N)return;t==='ok'?N.Haptics.notification({type:N.NotificationType.Success}).catch(()=>{}):N.Haptics.impact({style:N.ImpactStyle.Light}).catch(()=>{})},
 async restNote(at){if(!N)return;try{await N.LocalNotifications.cancel({notifications:[{id:1}]});if(at)await N.LocalNotifications.schedule({notifications:[{id:1,title:'Pause vorbei',body:'Nächster Satz!',schedule:{at:new Date(at),allowWhileIdle:true}}]})}catch{}},
 theme(m){if(!N||this._t===m)return;this._t=m;N.StatusBar.setStyle({style:m==='dark'?N.Style.Dark:m==='light'?N.Style.Light:N.Style.Default}).catch(()=>{})},
 async share(name,text){if(N){await N.Filesystem.writeFile({path:name,directory:N.Directory.Cache,data:text,encoding:N.Encoding.UTF8});const u=await N.Filesystem.getUri({path:name,directory:N.Directory.Cache});await N.Share.share({title:name,files:[u.uri]});return}
  const f=new File([text],name,{type:'application/json'});if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
if(!N&&'serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
