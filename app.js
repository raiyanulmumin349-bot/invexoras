import {firebaseConfig,OWNER_UID} from './config.js';
const V='https://www.gstatic.com/firebasejs/10.14.1/firebase-';
const $=id=>document.getElementById(id);
const el=(tag,text,fn,cls)=>{const e=document.createElement(tag);e.textContent=text;if(fn)e.onclick=()=>run(fn);if(cls)e.className=cls;return e};
const row=(...kids)=>{const d=el('div','',null,'row');d.append(...kids);return d};
const run=async f=>{try{await f()}catch(e){console.error(e);alert('কাজটি হয়নি: '+(e.code||e.message))}};
if(firebaseConfig.apiKey==='PASTE')$('login').onclick=()=>alert('আগে config.js ফাইলে Firebase-এর তথ্য বসান।');
else{
const [A,au,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+n+'.js')));
const app=A.initializeApp(firebaseConfig),auth=au.getAuth(app),db=F.getFirestore(app);
const {doc,collection,getDoc,getDocs,setDoc,addDoc,updateDoc,deleteDoc,onSnapshot,query,where,orderBy,limit,limitToLast,serverTimestamp,increment,arrayUnion,arrayRemove}=F;
let U,unsub=[],chatStop,pair;
const watch=(q,f)=>{const s=onSnapshot(q,f,e=>console.error(e));unsub.push(s);return s};
const name=async id=>(await getDoc(doc(db,'users',id))).data()?.name||'অজানা';
const sid=id=>id.slice(0,8).toUpperCase();
$('login').onclick=()=>run(()=>au.signInWithPopup(auth,new au.GoogleAuthProvider()));
$('logout').onclick=()=>run(async()=>{await au.signOut(auth);location.reload()});
au.onAuthStateChanged(auth,u=>run(async()=>{
 unsub.forEach(s=>s());unsub=[];U=u;$('login').hidden=!!u;
 document.querySelectorAll('[data-go]').forEach(b=>b.disabled=!u);if(!u)return;
 await setDoc(doc(db,'users',u.uid),{name:u.displayName||'User',photo:u.photoURL||'',sid:sid(u.uid)});
 const w=doc(db,'wallets',u.uid);if(!(await getDoc(w)).exists())await setDoc(w,{coins:0,owned:[]});
 $('who').textContent=u.displayName;$('myid').textContent='আপনার ID: '+sid(u.uid);$('fulluid').textContent='UID: '+u.uid;
 $('owner').hidden=u.uid!==OWNER_UID;
 let wallet={coins:0,owned:[]},items=[];
 const shop=()=>{$('coins').textContent='🪙 '+wallet.coins+' কয়েন';premium(wallet,items,w);
  $('shop').replaceChildren(...items.filter(d=>d.data().type!=='note').map(d=>{const x=d.data(),has=wallet.owned.includes(d.id);
   const r=row(el('span',x.name+' — '+x.price+' 🪙'),el('button',has?'কেনা আছে':'কিনুন',has?null:()=>updateDoc(w,{coins:wallet.coins-x.price,owned:arrayUnion(d.id),last:d.id})));
   if(u.uid===OWNER_UID)r.append(el('button','দাম বদলান',()=>{const p=Number(prompt('নতুন দাম',x.price));if(Number.isInteger(p)&&p>=0)return updateDoc(d.ref,{price:p})}));return r}))};
 watch(w,s=>{wallet=s.data()||wallet;shop()});watch(collection(db,'items'),s=>{items=s.docs;shop()});
 watch(query(collection(db,'links'),where('members','array-contains',u.uid)),async s=>{
  const rows=await Promise.all(s.docs.map(async d=>{const x=d.data(),other=x.members.find(m=>m!==u.uid),n=await name(other);
   if(x.status==='accepted')return row(el('span',n),el('button','মেসেজ',()=>openChat(d.id,n)),el('button','সরান',()=>deleteDoc(d.ref)));
   return x.from===u.uid?row(el('span',n+' (অপেক্ষায়)')):row(el('span',n),el('button','গ্রহণ',()=>updateDoc(d.ref,{status:'accepted'})),el('button','বাতিল',()=>deleteDoc(d.ref)))}));
  $('friends').replaceChildren(...rows)});
 watch(query(collection(db,'posts'),orderBy('at','desc'),limit(300)),s=>$('posts').replaceChildren(...s.docs.filter(d=>!d.data().type).map(d=>{const x=d.data(),liked=x.likes.includes(u.uid);
  const r=row(el('b',x.name),el('p',x.text),el('button',(liked?'❤️ ':'🤍 ')+x.likes.length,()=>updateDoc(d.ref,{likes:liked?arrayRemove(u.uid):arrayUnion(u.uid)})));
  if(x.uid===u.uid||u.uid===OWNER_UID)r.append(el('button','মুছুন',()=>deleteDoc(d.ref)));return r})));
}));
const ytId=url=>url.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/live\/)([\w-]{11})/)?.[1];
let items=[];
function actions(d){const x=d.data(),liked=x.likes.includes(U.uid),out=[
 el('button',(liked?'❤️ ':'🤍 ')+x.likes.length,()=>updateDoc(d.ref,{likes:liked?arrayRemove(U.uid):arrayUnion(U.uid)})),
 el('button','শেয়ার',async()=>{if(navigator.share)await navigator.share({title:x.text,url:x.url}).catch(()=>{});else{await navigator.clipboard.writeText(x.url);alert('লিংক কপি হয়েছে')}})];
 if(x.uid===U.uid||U.uid===OWNER_UID)out.push(el('button','মুছুন',async()=>{if(confirm('মুছে ফেলবেন?'))await deleteDoc(d.ref)}));return out}
const safe=d=>String(d.data().url).startsWith('https://');
function drawDocs(){const q=$('dq').value.trim().toLowerCase();
 $('doclist').replaceChildren(...items.filter(d=>d.data().type==='doc'&&safe(d)&&(d.data().text+' '+d.data().cat).toLowerCase().includes(q)).map(d=>{const x=d.data(),a=el('a','খুলুন / ডাউনলোড');a.href=x.url;a.target='_blank';a.rel='noopener';
  return row(el('p',x.text+' ('+(x.cat||'অন্যান্য')+') · '+x.name),a,...actions(d))}))}
function drawVideos(){$('vlist').replaceChildren(...items.filter(d=>d.data().type==='video'&&safe(d)&&ytId(d.data().url)).map(d=>{const x=d.data(),f=el('iframe','');f.src='https://www.youtube-nocookie.com/embed/'+ytId(x.url);f.allowFullscreen=true;f.loading='lazy';
  return row(f,el('p',x.text+' · '+x.name),...actions(d))}))}
$('dq').oninput=drawDocs;
document.querySelector('#videos .home').addEventListener('click',()=>document.querySelectorAll('#videos iframe').forEach(f=>f.src=f.src));
au.onAuthStateChanged(auth,u=>{if(u)watch(query(collection(db,'posts'),orderBy('at','desc'),limit(300)),s=>{items=s.docs;drawDocs();drawVideos()})});
const share=(type,title,url,cat)=>addDoc(collection(db,'posts'),{type,text:title,url,cat,uid:U.uid,name:U.displayName,likes:[],at:serverTimestamp()});
$('dadd').onclick=()=>run(async()=>{const t=$('dtitle').value.trim(),l=$('durl').value.trim();if(!t||!l.startsWith('https://'))return alert('নাম ও https:// লিংক দিন');await share('doc',t,l,take('dcat'));$('dtitle').value=$('durl').value=''});
$('vadd').onclick=()=>run(async()=>{const t=$('vtitle').value.trim(),l=$('vurl').value.trim();if(!t||!l.startsWith('https://')||!ytId(l))return alert('নাম ও সঠিক YouTube লিংক দিন');await share('video',t,l,'');$('vtitle').value=$('vurl').value=''});
function premium(wallet,list,w){const boss=U.uid===OWNER_UID;$('nowner').hidden=!boss;
 $('plist').replaceChildren(...list.filter(d=>d.data().type==='note').map(d=>{const x=d.data(),has=wallet.owned.includes(d.id),r=row(el('p',x.name+' — '+x.price+' 🪙 (আপনার কয়েন: '+wallet.coins+')'));
  if(has||boss)getDoc(doc(db,'premium',d.id)).then(s=>{const url=String(s.data()?.url);if(!url.startsWith('https://'))return;const a=el('a','খুলুন / ডাউনলোড');a.href=url;a.target='_blank';a.rel='noopener';r.append(a)}).catch(e=>console.error(e));
  else r.append(el('button','কিনুন',async()=>{if(wallet.coins<x.price)return alert('যথেষ্ট কয়েন নেই');if(confirm(x.price+' কয়েন দিয়ে কিনবেন?'))await updateDoc(w,{coins:wallet.coins-x.price,owned:arrayUnion(d.id),last:d.id})}));
  if(boss)r.append(el('button','দাম বদলান',()=>{const p=Number(prompt('নতুন দাম',x.price));if(Number.isInteger(p)&&p>=0)return updateDoc(d.ref,{price:p})}),el('button','মুছুন',async()=>{if(confirm('মুছে ফেলবেন?')){await deleteDoc(doc(db,'premium',d.id));await deleteDoc(d.ref)}}));
  return r}))}
$('nadd').onclick=()=>run(async()=>{const n=$('nname').value.trim(),price=Number($('nprice').value),url=$('nurl').value.trim();
 if(!n||$('nprice').value===''||!Number.isInteger(price)||price<0||!url.startsWith('https://'))return alert('নাম, দাম ও https:// লিংক দিন');
 const ref=doc(collection(db,'items'));await setDoc(doc(db,'premium',ref.id),{url});await setDoc(ref,{name:n,price,type:'note'});$('nname').value=$('nprice').value=$('nurl').value=''});
function openChat(id,n){pair=id;chatStop?.();show('chat');$('peer').textContent=n;$('msgs').replaceChildren();
 chatStop=watch(query(collection(db,'links',id,'messages'),orderBy('at'),limitToLast(100)),s=>{
  $('msgs').replaceChildren(...s.docs.map(d=>el('div',d.data().text,null,d.data().from===U.uid?'bubble mine':'bubble')));$('msgs').scrollTop=1e9})}
const take=id=>{const v=$(id).value.trim();$(id).value='';return v};
$('send').onclick=()=>run(async()=>{const text=take('text');if(text)await addDoc(collection(db,'links',pair,'messages'),{from:U.uid,text,at:serverTimestamp()})});
$('publish').onclick=()=>run(async()=>{const text=take('post');if(text)await addDoc(collection(db,'posts'),{uid:U.uid,name:U.displayName,text,likes:[],at:serverTimestamp()})});
const find=async code=>{const s=await getDocs(query(collection(db,'users'),where('sid','==',code.toUpperCase())));if(s.empty)throw Error('এই ID পাওয়া যায়নি');return s.docs[0].id};
$('add').onclick=()=>run(async()=>{const other=await find(take('fid'));if(other===U.uid)return;const m=[U.uid,other].sort();
 await setDoc(doc(db,'links',m.join('_')),{members:m,from:U.uid,status:'pending'});alert('অনুরোধ পাঠানো হয়েছে')});
$('give').onclick=()=>run(async()=>{const n=Number($('amount').value);if(!Number.isInteger(n)||!n)return;const id=await find($('to').value.trim());
 await updateDoc(doc(db,'wallets',id),{coins:increment(n)});alert('কয়েন দেওয়া হয়েছে');$('amount').value=''});
$('additem').onclick=()=>run(async()=>{const price=Number($('iprice').value),n=take('iname');if(n&&Number.isInteger(price)&&price>=0)await addDoc(collection(db,'items'),{name:n,price});$('iprice').value=''});
}
