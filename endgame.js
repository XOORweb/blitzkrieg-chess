
import {setup,review,nm,epSq} from "./engine.js";

const $=id=>document.getElementById(id);
const V={P:1,N:3,B:3,R:5,Q:9,K:0},SYM={K:"♚",Q:"♛",R:"♜",B:"♝",N:"♞",P:"♟"};
const NAME={w:"White",b:"Black"};
const GOOD=["brill","great","best","good","forced"];

export function history(log){
 const b=setup(),frames=[{b:b.slice(),last:null}];
 const ix=s=>(s[1]-1)*8+"abcdefgh".indexOf(s[0]);
 for(const e of log){
  const m=e.match(/^([a-h][1-8])([a-h][1-8])x?(?:=([RBN]))?$/);if(!m)continue;
  const f=ix(m[1]),t=ix(m[2]),p={...b[f]},cs=epSq(b,f,t),cap=b[cs],before=b.slice(),pr=m[3];
  if(pr)p.t=pr;
  b[cs]=null;b[t]=p;b[f]=null;
  frames.push({b:b.slice(),before,last:[f,t],f,t,c:p.c,cap,cs,pr});
 }
 return frames;
}
export const winner=S=>S.win||({White:"w",Black:"b"})[(S.over.match(/(White|Black) wins/)||[])[1]]||null;
const material=b=>b.reduce((s,p)=>p?s+(p.c==="w"?V[p.t]:-V[p.t]):s,0);

export function createEndgame({LB,me,online,onRematch,onNew,onView}){
 const dlg=$("end");
 let S=null,frames=null,rv=null,timer=0,playing=0,token=0,t0=0,t1=0,shown=false,lost=false,marks=[];

 function reset(){
  token++;clearTimeout(timer);stop();
  S=null;frames=null;rv=null;t0=0;t1=0;shown=false;lost=false;marks=[];
  if(dlg.open)dlg.close();
  $("rv").hidden=true;$("res").hidden=true;
 }

 function update(state){
  S=state;
  if(S.started&&!t0)t0=Date.now();
  const over=!!S.over;
  for(const id of["mi","mg","rs"])$(id).hidden=over;
  if(over)$("dr").hidden=true;
  $("res").hidden=!over;
  if(!over)return;
  if(!shown){
   shown=true;t1=Date.now();frames=history(S.log);
   analyse();
   timer=setTimeout(open,900);
  }
  buttons();
 }

 function open(){
  if(!S||!S.over)return;
  stop();
  const w=winner(S),mine=me(),draw=!w;
  const title=draw?"Draw":mine&&mine!=="s"?(w===mine?"You won":"You lost"):NAME[w]+" wins";
  $("end-title").textContent=title;
  $("end-why").textContent=S.over;
  dlg.dataset.r=draw?"draw":mine&&mine!=="s"&&w!==mine?"loss":"win";
  const kings=draw?["w","b"]:[w,w==="w"?"b":"w"];
  $("end-kings").innerHTML=kings.map((c,i)=>`<span class="k ${c}${!draw&&i?" down":""}">♚\uFE0E</span>`).join("");
  stats();buttons();
  if(!dlg.open)dlg.showModal();
 }

 function buttons(){
  const r=$("end-rematch"),mine=me();
  r.hidden=mine==="s";r.disabled=false;r.textContent="Rematch";
  if(!online())return;
  if(lost){r.disabled=true;r.textContent="Opponent left";}
  else if(S.rm===mine){r.disabled=true;r.textContent="Waiting for opponent…";}
  else if(S.rm)r.textContent="Accept rematch";
 }

 function stats(){
  const moved=frames.slice(1);
  const side=c=>{
   const own=moved.filter(x=>x.c===c),taken=own.filter(x=>x.cap);
   const ms=marks.filter((m,i)=>m&&moved[i].c===c);
   return{
    n:own.length,
    taken:taken.map(x=>SYM[x.cap.t]+"\uFE0E").join("")||"—",
    pts:taken.reduce((s,x)=>s+V[x.cap.t],0),
    good:ms.length===own.length&&own.length?Math.round(100*ms.filter(m=>GOOD.includes(m.k)).length/own.length)+"%":own.length?"…":"—",
    count:k=>ms.filter(m=>k.includes(m.k)).length
   };
  };
  const w=side("w"),b=side("b");
  const row=(label,a,z)=>`<tr><th scope="row">${label}</th><td>${a}</td><td>${z}</td></tr>`;
  const sec=Math.round((t1-t0)/1000);
  $("end-stats").innerHTML=
   `<tr><td></td><th scope="col">White</th><th scope="col">Black</th></tr>`+
   row("Moves",w.n,b.n)+
   row("Captured",w.taken,b.taken)+
   row("Points taken",w.pts,b.pts)+
   row("Good moves",w.good,b.good)+
   row("Brilliant / great",w.count(["brill","great"]),b.count(["brill","great"]))+
   row("Mistakes",w.count(["inacc","mistake"]),b.count(["inacc","mistake"]))+
   row("Blunders",w.count(["blunder"]),b.count(["blunder"]));
  $("end-time").textContent=`Game length ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`;
 }

 function analyse(){
  const my=++token,list=frames.slice(1);let i=0;
  const step=()=>{
   if(my!==token)return;
   const until=performance.now()+12;
   while(i<list.length&&performance.now()<until){const x=list[i];marks[i++]=review(x.before,x.f,x.t,x.pr);}
   if(dlg.open)stats();
   if(i<list.length)setTimeout(step,0);
   else if(rv&&rv.mode==="an"){panel();onView(null);}
  };
  setTimeout(step,0);
 }

 function start(mode){
  dlg.close();
  rv={mode,i:mode==="an"&&frames.length>1?1:0};
  $("rv").hidden=false;$("al").textContent="";
  panel();onView(null);
  if(mode==="rp")play();
 }
 function seek(i){
  if(!rv)return;
  i=Math.max(0,Math.min(frames.length-1,i));
  if(i===rv.i)return;
  const forward=i===rv.i+1;
  rv.i=i;panel();
  const x=frames[i];
  onView(forward?{f:x.f,t:x.t,cap:x.cap,cs:x.cs}:null);
 }
 function stop(){clearInterval(playing);playing=0;const p=$("rv-play");if(p)p.textContent="Play";}
 function play(){
  if(playing){stop();return;}
  if(rv.i===frames.length-1){rv.i=0;panel();onView(null);}
  $("rv-play").textContent="Pause";
  playing=setInterval(()=>{seek(rv.i+1);if(rv.i===frames.length-1)stop();},800);
 }
 function exit(){stop();rv=null;$("rv").hidden=true;$("al").textContent="";onView(null);}

 function graph(){
  const v=frames.map(x=>material(x.b)),n=Math.max(1,v.length-1),top=Math.max(5,...v.map(Math.abs));
  const x=i=>i/n*300,y=s=>30-s/top*27;
  $("rv-graph").innerHTML=
   `<line x1="0" y1="30" x2="300" y2="30" class="mid"/>`+
   `<polyline points="${v.map((s,i)=>x(i)+","+y(s)).join(" ")}"/>`+
   `<line x1="${x(rv.i)}" y1="0" x2="${x(rv.i)}" y2="60" class="cur"/>`;
 }
 function panel(){
  const an=rv.mode==="an",x=frames[rv.i],m=an&&rv.i?marks[rv.i-1]:null;
  $("rv-title").textContent=(an?"Analysis":"Replay")+`: move ${rv.i} of ${frames.length-1}`;
  $("rv-mode").textContent=an?"Watch replay":"Show analysis";
  $("rv-pos").max=frames.length-1;$("rv-pos").value=rv.i;
  $("rv-an").hidden=!an;
  if(!an)return;
  graph();
  let t="Starting position.";
  if(rv.i){
   if(!m)t="Analysing…";
   else t=`${NAME[x.c]} ${nm(x.f)}${nm(x.t)}${x.pr?"="+x.pr:""}: <b style="color:${LB[m.k][2]}">${LB[m.k][0]} ${LB[m.k][1]}</b>`+
    (m.best?`. Better was <b>${nm(m.best[0])}${nm(m.best[1])}${m.best[2]?"="+m.best[2]:""}</b> (dashed squares)`:"");
  }
  $("rv-info").innerHTML=t;
  $("rv-list").innerHTML=frames.slice(1).map((f,i)=>{
   const k=marks[i]&&marks[i].k;
   return`<button data-i="${i+1}"${rv.i===i+1?' aria-current="true"':""}>${i+1}. ${nm(f.f)}${nm(f.t)}${f.pr?"="+f.pr:""}${k?` <b style="color:${LB[k][2]}">${LB[k][0]}</b>`:""}</button>`;
  }).join("");
  const cur=$("rv-list").querySelector("[aria-current]"),box=$("rv-list");
  if(cur)box.scrollTop=cur.offsetTop-box.offsetTop-box.clientHeight/2;
 }

 function view(){
  if(!rv)return null;
  const x=frames[rv.i],m=rv.mode==="an"&&rv.i?marks[rv.i-1]:null;
  return{b:x.b,last:x.last,k:m&&m.k,to:x.t,best:m&&m.best};
 }

 $("end-rematch").onclick=()=>onRematch();
 $("end-replay").onclick=()=>start("rp");
 $("end-analyse").onclick=()=>start("an");
 $("end-new").onclick=()=>onNew();
 $("end-x").onclick=()=>dlg.close();
 $("res").onclick=()=>{exit();open();};
 $("rv-first").onclick=()=>{stop();seek(0);};
 $("rv-prev").onclick=()=>{stop();seek(rv.i-1);};
 $("rv-play").onclick=play;
 $("rv-next").onclick=()=>{stop();seek(rv.i+1);};
 $("rv-last").onclick=()=>{stop();seek(frames.length-1);};
 $("rv-pos").oninput=e=>{stop();seek(+e.target.value);};
 $("rv-mode").onclick=()=>{stop();rv.mode=rv.mode==="an"?"rp":"an";panel();onView(null);};
 $("rv-close").onclick=()=>{exit();open();};
 $("rv-list").onclick=e=>{const b=e.target.closest("button");if(b){stop();seek(+b.dataset.i);}};
 $("rv-graph").onclick=e=>{const r=$("rv-graph").getBoundingClientRect();stop();seek(Math.round((e.clientX-r.left)/r.width*(frames.length-1)));};
 document.addEventListener("keydown",e=>{
  if(!rv||dlg.open||e.target.id==="rv-pos")return;
  if(e.key==="ArrowLeft"){stop();seek(rv.i-1);e.preventDefault();}
  if(e.key==="ArrowRight"){stop();seek(rv.i+1);e.preventDefault();}
 });

 return{reset,update,view,opponentLeft(){lost=true;if(S&&S.over)buttons();}};
}
