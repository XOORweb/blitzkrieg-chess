export const BOTS=[
 {id:"pigeon", name:"Pigeon",      elo:300, bio:"Look at that! A bird!", depth:1,qs:0,noise:6,  rnd:.55,ms:200},
 {id:"pusher", name:"David", elo:600, bio:"Holy greed",                       depth:1,qs:0,noise:2.5,rnd:.25,ms:200},
 {id:"someone",  name:"Marthin", elo:900, bio:"Whoever he is",              depth:2,qs:0,noise:1.5,rnd:.12,ms:300},
 {id:"default",    name:"Default",       elo:1050,bio:"The most balanced of all",     depth:2,qs:1,noise:1.1,rnd:.08,ms:350,safe:true},
 {id:"average",    name:"Average",    elo:1200,bio:"Probably the same level as you",                                    depth:2,qs:2,noise:.8, rnd:.04,ms:400},
 {id:"mid",    name:"Mid",         elo:1500,bio:"Boring as hell",                  depth:3,qs:3,noise:.5, rnd:.01,ms:600},
 {id:"try",    name:"Tryhard",     elo:1800,bio:"Someone watched too much chess content",                            depth:3,qs:4,noise:.2, rnd:0,  ms:900},
 {id:"engine",   name:"Engine",    elo:2100,bio:"Simplistic Engine",                                   depth:4,qs:5,noise:.08,rnd:0,  ms:1400},
 {id:"painter",  name:"A painter",  elo:2400,bio:"Uhh, a painter that was.. i cannot continue this sentence",                                     depth:6,qs:6,noise:.02,rnd:0,  ms:2200},
];

const TY={P:1,N:2,B:3,R:4,Q:5,K:6};
const VAL=[0,1,3,3,5,9,0];
const INF=1e6,WIN=1e5;
const KN=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
const OR=[[1,0],[-1,0],[0,1],[0,-1]],DG=[[1,1],[1,-1],[-1,1],[-1,-1]],AL=OR.concat(DG);

let A=new Int8Array(64),KC=[0,0],PC=[0,0],nodes=0,deadline=0,abort=false,canAbort=false,QD=0;

const sg=v=>v>0?1:-1,ab=v=>v>0?v:-v;
const at=(r,f)=>r>=0&&r<8&&f>=0&&f<8;

function load(b){
 A=new Int8Array(64);PC=[0,0];
 for(let i=0;i<64;i++){const p=b[i];if(p){const c=p.c==="w"?1:-1;A[i]=c*TY[p.t];PC[c===1?0:1]++;}}
}

function pawn(i,r,f,s,co,out){
 const d=s,st=s===1?1:6;
 const cap=(rr,ff)=>{if(!at(rr,ff))return;const j=rr*8+ff,u=A[j];if(u&&sg(u)!==s)out.push(i|j<<6);};
 if(!co){
  const free=(rr,ff)=>at(rr,ff)&&!A[rr*8+ff];
  if(free(r+d,f)){out.push(i|((r+d)*8+f)<<6);if(r===st&&free(r+2*d,f))out.push(i|((r+2*d)*8+f)<<6);}
  let friend=false;
  for(const[dr,df]of OR){const rr=r+dr,ff=f+df;if(at(rr,ff)){const u=A[rr*8+ff];if(u&&sg(u)===s){friend=true;break;}}}
  if(friend)for(const df of[-1,1])if(free(r,f+df))out.push(i|(r*8+f+df)<<6);
 }
 for(const df of[-1,1]){cap(r,f+df);cap(r+d,f+df);cap(r-d,f+df);}
}

function gen(s,co){
 const out=[];
 for(let i=0;i<64;i++){
  const v=A[i];if(!v||sg(v)!==s)continue;
  const t=v*s,r=i>>3,f=i&7;
  if(t===1){pawn(i,r,f,s,co,out);continue;}
  if((t===2||t===3)&&!co){
   let friend=false;
   for(const[dr,df]of OR){const rr=r+dr,ff=f+df;if(at(rr,ff)){const u=A[rr*8+ff];if(u&&sg(u)===s){friend=true;break;}}}
   if(friend)for(const df of[-1,1])if(at(r,f+df)&&!A[r*8+f+df])out.push(i|(r*8+f+df)<<6);
  }
  if(t===2||t===6){
   for(const[dr,df]of t===2?KN:AL){
    const rr=r+dr,ff=f+df;if(!at(rr,ff))continue;
    const j=rr*8+ff,u=A[j];
    if(!u){if(!co)out.push(i|j<<6);}else if(sg(u)!==s)out.push(i|j<<6);
   }
   continue;
  }
  for(const[dr,df]of t===3?DG:t===4?OR:AL){
   let rr=r+dr,ff=f+df;
   while(at(rr,ff)){
    const j=rr*8+ff,u=A[j];
    if(!u){if(!co)out.push(i|j<<6);}else{if(sg(u)!==s)out.push(i|j<<6);break;}
    rr+=dr;ff+=df;
   }
  }
 }
 return out;
}

export function genMoves(b,c){load(b);return gen(c==="w"?1:-1,false).map(m=>[m&63,m>>6]);}

function order(ms){
 const k=ms.map(m=>{const cp=A[m>>6],p=A[m&63];return[cp?(ab(cp)===6?1e4:VAL[ab(cp)]*100)-VAL[ab(p)]:0,m];});
 k.sort((a,b)=>b[0]-a[0]);
 return k.map(x=>x[1]);
}

function ev(s){
 let sc=0;
 for(let i=0;i<64;i++){
  const v=A[i];if(!v)continue;
  const c=sg(v),t=v*c,r=i>>3,f=i&7;
  let x=VAL[t];
  if(t===1){const pr=c===1?r:7-r;x+=.012*pr*pr;}
  else if(t===2||t===3)x+=.06*(3.5-Math.max(Math.abs(r-3.5),Math.abs(f-3.5)));
  sc+=c*x;
 }
 sc+=.03*(KC[1]*KC[1]-KC[0]*KC[0]);
 return s*sc;
}

function child(m,s,d,al,be,ply,q){
 const f=m&63,t=m>>6,p=A[f],cp=A[t],si=s===1?0:1,oi=1-si;
 if(cp&&ab(cp)===6)return WIN-ply;
 const king=ab(p)===6,kc0=KC[si];
 A[t]=(p===1&&t>>3===7)||(p===-1&&t>>3===0)?2*s:p;A[f]=0;
 if(cp)PC[oi]--;
 if(king)KC[si]=cp?0:kc0+1;
 let sc;
 if(king&&KC[si]>=10)sc=-WIN+ply;
 else if(PC[oi]===1)sc=WIN-ply;
 else sc=-(q?qs(-be,-al,-s,ply+1,d):nm(d,-be,-al,-s,ply+1));
 A[f]=p;A[t]=cp;if(cp)PC[oi]++;KC[si]=kc0;
 return sc;
}

function nm(d,al,be,s,ply){
 if(((++nodes)&2047)===0&&canAbort&&Date.now()>deadline)abort=true;
 if(abort)return 0;
 if(d<=0)return qs(al,be,s,ply,QD);
 const ms=order(gen(s,false));
 if(!ms.length)return -WIN+ply;
 let best=-INF;
 for(const m of ms){
  const sc=child(m,s,d-1,al,be,ply,false);
  if(abort)return 0;
  if(sc>best)best=sc;
  if(best>al)al=best;
  if(al>=be)break;
 }
 return best;
}

function qs(al,be,s,ply,d){
 nodes++;
 const st=ev(s);
 if(d<=0||st>=be)return st;
 let best=st;if(best>al)al=best;
 for(const m of order(gen(s,true))){
  const sc=child(m,s,d-1,al,be,ply,true);
  if(sc>best)best=sc;
  if(best>al)al=best;
  if(al>=be)break;
 }
 return best;
}

function hangsKing(m,s){
 const f=m&63,t=m>>6,p=A[f],cp=A[t],si=s===1?0:1;
 if(cp&&ab(cp)===6)return false;
 if(ab(p)===6&&!cp&&KC[si]+1>=10)return true;
 A[t]=(p===1&&t>>3===7)||(p===-1&&t>>3===0)?2*s:p;A[f]=0;
 let bad=false;
 for(const x of gen(-s,true))if(ab(A[x>>6])===6){bad=true;break;}
 A[f]=p;A[t]=cp;
 return bad;
}

const gauss=()=>(Math.random()+Math.random()+Math.random()+Math.random()-2)*1.732;

export function botMove(S,lvl,opts){
 load(S.b);
 const s=S.turn==="w"?1:-1;
 KC=[S.kc.w,S.kc.b];
 let ms=gen(s,false);
 if(!ms.length)return null;
 if(Math.random()<lvl.rnd){
  let pool=ms;
  if(lvl.safe){const ok=ms.filter(x=>!hangsKing(x,s));if(ok.length)pool=ok;}
  const m=pool[Math.floor(Math.random()*pool.length)];return[m&63,m>>6];
 }
 QD=lvl.qs;nodes=0;abort=false;
 deadline=Date.now()+((opts&&opts.ms)||lvl.ms);
 ms=order(ms);
 const margin=lvl.noise>=1?INF:lvl.noise*3+.05;
 let done=null;
 for(let d=1;d<=lvl.depth;d++){
  canAbort=d>1;
  const cur=[];let best=-INF;
  for(const m of ms){
   const sc=child(m,s,d-1,best===-INF?-INF:best-margin,INF,0,false);
   if(abort)break;
   cur.push([m,sc]);if(sc>best)best=sc;
  }
  if(abort)break;
  done=cur;
  cur.sort((a,b)=>b[1]-a[1]);
  ms=cur.map(x=>x[0]);
  if(best>=WIN-100)break;
 }
 let pick=done[0],bs=-Infinity;
 for(const[m,sc]of done){
  const v=Math.abs(sc)>WIN/2?sc:sc+gauss()*lvl.noise;
  if(v>bs){bs=v;pick=[m,sc];}
 }
 return[pick[0]&63,pick[0]>>6];
}
