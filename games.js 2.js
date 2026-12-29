// Vexoras গেম: দাবা ও রঙ কার্ড (UNO-ধাঁচ)
function game(){page('গেম');add(app,el('button','♟ দাবা: দুইজন',()=>chess(false)),el('button','♟ দাবা: কম্পিউটার',()=>chess(true)),el('button','🃏 রঙ কার্ড',cards))}

function chess(cpu){page('দাবা');
let b=[...'rnbqkbnr'+'p'.repeat(8)+'.'.repeat(32)+'P'.repeat(8)+'RNBQKBNR'],white=true,sel=-1,over='';
const view=el('div');app.append(view);
const isW=p=>p!=='.'&&p===p.toUpperCase(),mine=(p,w)=>p!=='.'&&isW(p)===w;
function raw(b,i){const p=b[i],w=isW(p),t=p.toLowerCase(),r=i>>3,c=i%8,out=[];
const inside=(y,x)=>y>=0&&y<8&&x>=0&&x<8;
if(t==='p'){const d=w?-1:1,y=r+d;if(!inside(y,c))return out;
if(b[y*8+c]==='.'){out.push(y*8+c);if(r===(w?6:1)&&b[(r+2*d)*8+c]==='.')out.push((r+2*d)*8+c)}
for(const x of [c-1,c+1])if(inside(y,x)&&mine(b[y*8+x],!w))out.push(y*8+x);return out}
const line=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]];
const dirs=t==='r'?line:t==='b'?diag:t==='n'?[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]:[...line,...diag];
for(const [dy,dx] of dirs){let y=r+dy,x=c+dx;while(inside(y,x)){const q=b[y*8+x];if(mine(q,w))break;out.push(y*8+x);if(q!=='.'||t==='n'||t==='k')break;y+=dy;x+=dx}}
return out}
const move=(b,f,t)=>{const n=b.slice();n[t]=n[f];n[f]='.';if(n[t]==='P'&&t<8)n[t]='Q';if(n[t]==='p'&&t>55)n[t]='q';return n};
const check=(b,w)=>{const k=b.indexOf(w?'K':'k');return b.some((p,i)=>mine(p,!w)&&raw(b,i).includes(k))};
const legal=i=>raw(b,i).filter(t=>!check(move(b,i,t),isW(b[i])));
const all=()=>b.flatMap((p,i)=>mine(p,white)?legal(i).map(t=>[i,t]):[]);
function play(f,t){b=move(b,f,t);white=!white;sel=-1;
if(!all().length)over=check(b,white)?(white?'কিস্তিমাত! কালো জিতেছে':'কিস্তিমাত! সাদা জিতেছে'):'ড্র';
draw();
if(cpu&&!white&&!over)setTimeout(()=>{const v={'.':0,P:1,N:3,B:3,R:5,Q:9};const m=all().map(m=>[m,v[b[m[1]]]+Math.random()]).sort((a,c)=>c[1]-a[1])[0][0];play(...m)},400)}
function draw(){view.textContent='';view.append(box(over||(white?'সাদার চাল':'কালোর চাল')+(!over&&check(b,white)?' (চেক!)':'')));
const g=el('div');g.style.cssText='display:grid;grid-template-columns:repeat(8,1fr)';const hints=sel<0?[]:legal(sel);
b.forEach((p,i)=>{const s=el('button',p==='.'?'':{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}[p.toLowerCase()]+'\uFE0E',()=>{
if(over||(cpu&&!white))return;if(hints.includes(i))return play(sel,i);sel=mine(b[i],white)?i:-1;draw()});
s.style.cssText='margin:0;padding:0;border-radius:0;aspect-ratio:1;min-width:0;font-size:min(8.5vw,38px);line-height:1;background:'+(i===sel?'#ffc43d':hints.includes(i)?'#7ee0b8':((i>>3)+i)%2?'#4d8a7d':'#d9efe6')+';color:'+(isW(p)?'#fff':'#000')+';text-shadow:0 0 2px '+(isW(p)?'#000':'#fff');g.append(s)});
view.append(g,el('button','নতুন খেলা',()=>chess(cpu)))}
draw()}

function cards(){page('রঙ কার্ড');
const C=['🔴','🔵','🟢','🟡'],V=['0','1','2','3','4','5','6','7','8','9','স্কিপ','+২','★'];
const card=()=>{const v=V[Math.random()*V.length|0];return{c:v==='★'?'':C[Math.random()*4|0],v}};
const hand=()=>Array.from({length:7},card);
let me=hand(),pc=hand(),top={c:C[0],v:'5'},end='',pick=-1;
const view=el('div');app.append(view);
const fit=x=>x.v==='★'||x.c===top.c||x.v===top.v;
function put(h,i,col){const x=h.splice(i,1)[0];top={c:col||x.c,v:x.v};const other=h===me?pc:me;
if(x.v==='+২')other.push(card(),card());
if(!h.length){end=h===me?'আপনি জিতেছেন!':'কম্পিউটার জিতেছে';return false}
return x.v==='স্কিপ'||x.v==='+২'}
function bot(){let again=true;while(again&&!end){const i=pc.findIndex(fit);if(i<0){pc.push(card());break}again=put(pc,i,pc[i].v==='★'?C[Math.random()*4|0]:'')}draw()}
function mineMove(i,col){pick=-1;if(put(me,i,col))draw();else bot()}
function draw(){view.textContent='';view.append(box(end||'টেবিলে: '+top.c+' '+top.v+' | কম্পিউটারের কার্ড: '+pc.length));
if(end)return view.append(el('button','আবার খেলুন',cards));
if(pick>=0)return C.forEach(c=>view.append(el('button',c+' রঙ নিন',()=>mineMove(pick,c))));
me.forEach((x,i)=>{const s=el('button',x.c+' '+x.v,()=>{if(!fit(x))return;if(x.v==='★'){pick=i;draw()}else mineMove(i)});if(!fit(x))s.style.opacity=.45;view.append(s)});
view.append(el('button','কার্ড তুলুন',()=>{me.push(card());bot()}))}
draw()}
