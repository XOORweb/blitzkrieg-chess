export const BOTS=[
 {id:"pigeon", name:"Pigeon",      elo:300, bio:"Look at that! A bird!", depth:1,qs:0,noise:1.5,err:0.6,loss:6,ms:200},
 {id:"pusher", name:"David", elo:600, bio:"Holy greed",                       depth:1,qs:2,noise:0.6,err:0.4,loss:3,ms:300},
 {id:"someone",  name:"Marthin", elo:900, bio:"Whoever he is",              depth:2,qs:4,noise:0.4,err:0.3,loss:1.8,ms:500},
 {id:"default",    name:"Default",       elo:1050,bio:"The most balanced of all",     depth:2,qs:6,noise:0.3,err:0.2,loss:1.2,ms:600},
 {id:"average",    name:"Average",    elo:1200,bio:"Probably the same level as you",                                    depth:3,qs:6,noise:0.25,err:0.15,loss:0.9,ms:800},
 {id:"mid",    name:"Mid",         elo:1500,bio:"Boring as hell",                  depth:3,qs:8,noise:0.15,err:0.08,loss:0.6,ms:1000},
 {id:"try",    name:"Tryhard",     elo:1800,bio:"Someone watched too much chess content",                            depth:4,qs:8,noise:0.08,err:0.03,loss:0.4,ms:1400},
 {id:"engine",   name:"Engine",    elo:2100,bio:"Simplistic Engine",                                   depth:5,qs:10,noise:0.03,err:0,loss:0,ms:2000},
 {id:"painter",  name:"A painter",  elo:2400,bio:"Uhh, a painter that was.. i cannot continue this sentence",                                     depth:7,qs:10,noise:0,err:0,loss:0,ms:3000},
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
 let sc=0,mat=[0,0],kp=[-1,-1];
 const und=[0,0],qo=[0,0];
 for(let i=0;i<64;i++){
  const v=A[i];if(!v)continue;
  const c=sg(v),t=v*c,r=i>>3,f=i&7,rel=c===1?r:7-r,si=c===1?0:1;
  const mid=3.5-Math.max(Math.abs(r-3.5),Math.abs(f-3.5));
  let x=VAL[t];mat[si]+=VAL[t];
  if(t===1)x+=.008*rel*rel+(f>1&&f<6?.06*Math.min(rel-1,3):0);
  else if(t===2||t===3){x+=.09*mid;if(rel===0){x-=.25;und[si]++;}}
  else if(t===4){if(rel===6)x+=.2;}
  else if(t===5){x+=.02*mid;if(rel>1)qo[si]=1;}
  else kp[si]=i;

  if(t!==6&&OR.some(([dr,df])=>at(r+dr,f+df)&&A[(r+dr)*8+f+df]*c>0))x+=.03;
  sc+=c*x;
 }

 sc-=.12*(und[0]*qo[0]-und[1]*qo[1]);
 for(let si=0;si<2;si++){
  const k=kp[si];if(k<0)continue;
  const c=si?-1:1,r=k>>3,f=k&7,rel=si?7-r:r;
  let g=0;
  for(const[dr,df]of AL)if(at(r+dr,f+df)&&A[(r+dr)*8+f+df]*c>0)g++;
  const danger=Math.min(1,mat[1-si]/25);
  sc+=c*(.12*Math.min(g,4)-.25*rel)*danger;
 }
 const diff=mat[0]-mat[1];
 sc+=diff*4/(mat[0]+mat[1]+20);
 // первые 3 хода королём подряд ничего не стоят
 const k0=Math.max(0,KC[0]-3),k1=Math.max(0,KC[1]-3);
 sc+=.06*(k1*k1-k0*k0);
 return s*sc;
}

function hitsKing(s){
 for(const m of gen(s,true))if(ab(A[m>>6])===6)return true;
 return false;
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
 if(((++nodes)&2047)===0&&canAbort&&Date.now()>deadline)abort=true;
 if(abort)return 0;
 if(hitsKing(s))return WIN-ply;
 const evade=d>QD-3&&d>0&&hitsKing(-s);
 let best=-INF;
 if(!evade){
  best=ev(s);
  if(d<=0||best>=be)return best;
  if(best>al)al=best;
 }
 for(const m of order(gen(s,!evade))){
  const sc=child(m,s,d-1,al,be,ply,true);
  if(sc>best)best=sc;
  if(best>al)al=best;
  if(al>=be)break;
 }
 return best===-INF?-WIN+ply:best;
}

const gauss=()=>(Math.random()+Math.random()+Math.random()+Math.random()-2)*1.732;

function pokePenalty(m,s){
 const f=m&63,t=m>>6,p=A[f];
 if(A[t])return 0;
 A[t]=p;A[f]=0;
 const check=hitsKing(s);
 A[f]=p;A[t]=0;
 if(!check)return 0;
 const early=Math.max(0,Math.min(1,(PC[0]+PC[1]-20)/10));
 return .15+.6*early;
}

export function botMove(S,lvl,opts){
 load(S.b);
 const s=S.turn==="w"?1:-1;
 KC=[S.kc.w,S.kc.b];
 let ms=gen(s,false);
 if(!ms.length)return null;
 QD=lvl.qs;nodes=0;abort=false;
 deadline=Date.now()+((opts&&opts.ms)||lvl.ms);
 ms=order(ms);
 const margin=Math.max(lvl.loss,lvl.noise*3)+.05;
 let done=null;
 for(let d=1;d<=lvl.depth;d++){
  canAbort=d>1;
  const cur=[];let best=-INF;
  for(const m of ms){
   const pen=pokePenalty(m,s);
   let sc=child(m,s,d-1,best===-INF?-INF:best-margin+pen,INF,0,false);
   if(abort)break;
   if(Math.abs(sc)<WIN/2)sc-=pen;
   cur.push([m,sc]);if(sc>best)best=sc;
  }
  if(abort)break;
  done=cur;
  cur.sort((a,b)=>b[1]-a[1]);
  ms=cur.map(x=>x[0]);
  if(best>=WIN-100)break;
 }
 const top=done[0][1],out=m=>[m&63,m>>6];
 if(Math.abs(top)>WIN/2)return out(done[0][0]);
 const prev=(S.log||[]).filter(x=>/^[a-h][1-8][a-h][1-8]/.test(x)).at(-2);
 const sq=t=>(t.charCodeAt(1)-49)*8+t.charCodeAt(0)-97;
 const undo=prev?sq(prev.slice(2,4))|sq(prev.slice(0,2))<<6:-1;
 const scored=done.map(([m,sc])=>[m,m===undo?sc-.3:sc]);
 if(Math.random()<lvl.err){
  const pool=scored.filter(x=>x[1]>=top-lvl.loss);
  if(pool.length)return out(pool[Math.floor(Math.random()*pool.length)][0]);
 }
 let pick=scored[0][0],bs=-Infinity;
 for(const[m,sc]of scored){
  if(sc<top-margin)continue;
  const v=sc+gauss()*lvl.noise;
  if(v>bs){bs=v;pick=m;}
 }
 return out(pick);
}
