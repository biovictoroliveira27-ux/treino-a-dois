// Imitação do Firestore para testes: merge por campo, apagar campo, intervalo por id, lote, rede ligada/desligada e as regras publicadas.
(function(){
const DB=window.__DB=window.__DB||{}, DEL={__del:1}; const subs=new Set(); window.__writes=[]; let user=null; const cbs=[];
const isO=x=>x&&typeof x==='object'&&!Array.isArray(x)&&x!==DEL; const cl=x=>JSON.parse(JSON.stringify(x));
const mg=(t,p)=>{for(const k in p){const v=p[k]; if(v===DEL)delete t[k]; else if(isO(v)&&Object.keys(v).length){ if(!isO(t[k]))t[k]={}; mg(t[k],v);} else t[k]=cl(v);} return t;};
const bad=(x,p='')=>{ if(x===undefined) throw new Error('undefined em '+p); if(Array.isArray(x)) x.forEach((y,i)=>{ if(Array.isArray(y)) throw new Error('lista dentro de lista '+p); bad(y,p+'['+i+']')}); else if(isO(x)) for(const k in x) bad(x[k],p+'.'+k); };
const allow=path=>{const s=path.split('/'); if(s[0]==='users')return s.length===2; if(s[0]==='couples')return s.length===2||(s.length===4&&s[2]==='sessions'); return false;};
const deny=()=>Object.assign(new Error('negado'),{code:'permission-denied'});
const fire=()=>setTimeout(()=>subs.forEach(f=>f()),0);
const setD=(path,d,o)=>{ if(!allow(path))throw deny(); bad(d,path); window.__writes.push(path); DB[path]=o&&o.merge?mg(DB[path]?cl(DB[path]):{},d):cl(d); };
const doc=path=>({path,id:path.split('/').pop(),get:async()=>({id:path.split('/').pop(),exists:!!DB[path],data:()=>DB[path]&&cl(DB[path])}),set:async(d,o)=>{setD(path,d,o);fire();},update:async d=>{if(!DB[path])throw Object.assign(new Error(),{code:'not-found'});fire();},delete:async()=>{delete DB[path];fire();},collection:c=>col(path+'/'+c)});
const col=(path,f=[],ord)=>{ const run=()=>Object.keys(DB).filter(k=>k.startsWith(path+'/')&&k.slice(path.length+1).indexOf('/')<0).map(k=>({id:k.slice(path.length+1),d:DB[k]})).filter(x=>f.every(([a,op,v])=>{const y=a==='__id'?x.id:x.d[a]; if(y===undefined)return false; return op==='>='?y>=v:op==='<'?y<v:op==='>'?y>v:y===v;})).filter(x=>!ord||x.d[ord]!==undefined).sort((a,b)=>{const p=ord?a.d[ord]:a.id,q=ord?b.d[ord]:b.id;return p<q?-1:1;});
 const snap=()=>({metadata:{fromCache:!navigator.onLine},docs:run().map(x=>({id:x.id,data:()=>cl(x.d),metadata:{hasPendingWrites:false}}))});
 return {doc:id=>doc(path+'/'+id),where:(a,o,v)=>col(path,[...f,[a,o,v]],ord),orderBy:a=>col(path,f,a),limit:()=>col(path,f,ord),get:async o=>{ if(o&&o.source==='server'&&!navigator.onLine)throw Object.assign(new Error(),{code:'unavailable'}); return snap();},onSnapshot:(o,n)=>{const g=()=>n(snap());subs.add(g);setTimeout(g,5);return()=>subs.delete(g);}}; };
const F=()=>({collection:c=>col(c),enablePersistence:async()=>{},settings(){},enableNetwork:async()=>fire(),disableNetwork:async()=>{},batch:()=>{const q=[];return{set:(r,d,o)=>q.push(()=>setD(r.path,d,o)),delete:r=>q.push(()=>{window.__writes.push('DEL '+r.path);delete DB[r.path];}),commit:async()=>{q.forEach(x=>x());fire();}}}});
F.FieldValue={delete:()=>DEL,arrayUnion:x=>x}; F.FieldPath={documentId:()=>'__id'}; F.CACHE_SIZE_UNLIMITED=-1;
const U={uid:'u1',displayName:'Pedro Exemplo',email:'pedro@exemplo.com'};
window.firebase={initializeApp(){},firestore:F,auth:Object.assign(()=>({onAuthStateChanged:f=>{cbs.push(f);if(localStorage.__in)user=U;setTimeout(()=>f(user),5);},signInWithPopup:async()=>{user=U;localStorage.__in='1';cbs.forEach(f=>f(user));},signOut:async()=>{delete localStorage.__in;user=null;cbs.forEach(f=>f(null));}}),{GoogleAuthProvider:function(){}})};
window.__fire=fire;
})();
