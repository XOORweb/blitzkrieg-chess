
export const BOTS=[
 {id:"pigeon",  name:"Pigeon",    elo:300, bio:"Look at that! A bird!", depth:1,qs:2,temp:1.2, habit:1,  focus:.55,loss:2.5, ms:200, blunder:3},
 {id:"pusher",  name:"David",     elo:600, bio:"Holy greed",            depth:1,qs:3,temp:.8,  habit:1,  focus:.7, loss:1.8, ms:300, blunder:1.5},
 {id:"someone", name:"Marthin",   elo:900, bio:"Whoever he is",         depth:2,qs:3,temp:.6,  habit:.9, focus:.78,loss:1.4, ms:500, blunder:1},
 {id:"default", name:"Default",   elo:1050,bio:"The most balanced of all",depth:2,qs:4,temp:.45,habit:.8,focus:.85,loss:1.1, ms:600, blunder:.5},
 {id:"average", name:"Average",   elo:1200,bio:"Probably the same level as you",depth:2,qs:5,temp:.32,habit:.7,focus:.9,loss:.9,ms:800, blunder:0},
 {id:"mid",     name:"Mid",       elo:1500,bio:"Boring as hell",        depth:3,qs:5,temp:.22, habit:.5, focus:.95,loss:.65,ms:1000,blunder:0},
 {id:"try",     name:"Tryhard",   elo:1800,bio:"Someone watched too much chess content",depth:3,qs:8,temp:.12,habit:.3,focus:1,loss:.4,ms:1400,blunder:0},
 {id:"engine",  name:"Engine",    elo:2100,bio:"Simplistic Engine",     depth:5,qs:10,temp:.04,habit:0, focus:1,  loss:.15,ms:2000,blunder:0},
 {id:"painter", name:"A painter", elo:2400,bio:"Uhh, a painter that was.. i cannot continue this sentence",depth:7,qs:10,temp:0,habit:0,focus:1,loss:0,ms:3000,blunder:0},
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

const to=m=>m>>6&63;
const victim=to;

function pawn(i,r,f,s,co,out){
 const d=s,st=s===1?1:6;
 const add=j=>{if((j>>3)===(s===1?7:0))for(const pr of[4,3,2])out.push(i|j<<6|pr<<12);else out.push(i|j<<6);};
 const cap=(rr,ff)=>{if(!at(rr,ff))return;const j=rr*8+ff,u=A[j];if(u&&sg(u)!==s)add(j);};
 if(!co){
  const free=(rr,ff)=>at(rr,ff)&&!A[rr*8+ff];
  if(free(r+d,f)){add((r+d)*8+f);if(r===st&&free(r+2*d,f))out.push(i|((r+2*d)*8+f)<<6);}
  let friend=false;
  for(const[dr,df]of OR){const rr=r+dr,ff=f+df;if(at(rr,ff)){const u=A[rr*8+ff];if(u&&sg(u)===s){friend=true;break;}}}
  if(friend)for(const df of[-1,1])if(free(r,f+df))add(r*8+f+df);
 }
 for(const df of[-1,1]){
  cap(r+d,f+df);
  if(s===1?r<2:r>5)cap(r-d,f+df);
  cap(r,f+df);
 }
}

function gen(s,co){
 const out=[];
 for(let i=0;i<64;i++){
  const v=A[i];if(!v||sg(v)!==s)continue;
  const t=v*s,r=i>>3,f=i&7;
  if(t===1){pawn(i,r,f,s,co,out);continue;}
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

const unpack=m=>m>>12?[m&63,to(m),"  NBR"[m>>12]]:[m&63,to(m)];

export function genMoves(b,c){load(b);return gen(c==="w"?1:-1,false).map(unpack);}

function order(ms){
 const k=ms.map(m=>{const cp=A[victim(m)],p=A[m&63];return[cp?(ab(cp)===6?1e4:VAL[ab(cp)]*100)-VAL[ab(p)]:0,m];});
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
 const k0=Math.max(0,KC[0]-3),k1=Math.max(0,KC[1]-3);
 sc+=.06*(k1*k1-k0*k0);
 return s*sc;
}

function hitsKing(s){
 for(const m of gen(s,true))if(ab(A[victim(m)])===6)return true;
 return false;
}

function child(m,s,d,al,be,ply,q){
 const f=m&63,t=to(m),v=victim(m),pr=m>>12,p=A[f],cp=A[v],si=s===1?0:1,oi=1-si;
 if(cp&&ab(cp)===6)return WIN-ply;
 const king=ab(p)===6,kc0=KC[si];
 A[v]=0;A[t]=pr?pr*s:p;A[f]=0;
 if(cp)PC[oi]--;
 KC[si]=king&&!cp&&PC[si]<=6?kc0+1:0;
 let sc;
 if(king&&KC[si]>=10)sc=-WIN+ply;
 else if(PC[oi]===1)sc=WIN-ply;
 else sc=-(q?qs(-be,-al,-s,ply+1,d):nm(d,-be,-al,-s,ply+1));
 A[t]=0;A[v]=cp;A[f]=p;if(cp)PC[oi]++;KC[si]=kc0;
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

function exchange(sq,side){
 let best=-1,low=99;
 for(const m of gen(side,true)){
  if(victim(m)!==sq)continue;
  const t=ab(A[m&63]),v=t===6?100:VAL[t];
  if(v<low){low=v;best=m;}
 }
 if(best<0)return 0;
 if(ab(A[sq])===6)return 100;
 return Math.max(0,see(best,side));
}

function see(m,s){
 const f=m&63,t=to(m),v=victim(m),p=A[f],cp=A[v];
 if(ab(cp)===6)return 100;
 A[v]=0;A[t]=m>>12?(m>>12)*s:p;A[f]=0;
 const net=VAL[ab(cp)]-exchange(t,-s);
 A[t]=0;A[v]=cp;A[f]=p;
 return net;
}

function pokePenalty(m,s){
 const f=m&63,t=to(m),p=A[f];
 if(A[victim(m)])return 0;
 A[t]=p;A[f]=0;
 const check=hitsKing(s);
 A[f]=p;A[t]=0;
 if(!check)return 0;
 const early=Math.max(0,Math.min(1,(PC[0]+PC[1]-20)/10));
 return .15+.6*early;
}

const sq=t=>(t.charCodeAt(1)-49)*8+t.charCodeAt(0)-97;

function penalty(m,s,prev){
 const f=m&63,t=to(m),mover=ab(A[f]),cp=ab(A[victim(m)]);
 let pen=pokePenalty(m,s);
 if(mover===5){
  if(!cp&&PC[0]+PC[1]>24){
   pen+=.6;
   if(prev&&sq(prev.slice(2,4))===f)pen+=.6;
  }
  if(cp===5&&see(m,s)<=0){
   let diff=0;
   for(let i=0;i<64;i++)if(A[i])diff+=sg(A[i])*s*VAL[ab(A[i])];
   if(diff<3)pen+=.5;
  }
 }
 if(prev&&(m&4095)===(sq(prev.slice(2,4))|sq(prev.slice(0,2))<<6))pen+=.3;
 return pen;
}

function habit(m,s,last){
 const f=m&63,t=to(m),mover=ab(A[f]),cp=ab(A[victim(m)]);
 let h=0;
 if(cp){h+=.3+.05*VAL[cp];if(last===t)h+=.4;}
 else{
  const fwd=((t>>3)-(f>>3))*s;
  if(fwd>0&&mover!==6)h+=.1;
  if(fwd<0)h-=.25;
  if(fwd===0&&mover===1)h-=.2;
 }
 if(mover!==6&&exchange(f,-s)>0)h+=.35;
 return h;
}

const pickRandom=a=>a[Math.floor(Math.random()*a.length)];

export function botMove(S,lvl,opts){
 load(S.b);
 const s=S.turn==="w"?1:-1;
 KC=[S.kc.w,S.kc.b];
 let ms=gen(s,false);
 if(!ms.length)return null;
 QD=lvl.qs;nodes=0;abort=false;
 deadline=Date.now()+((opts&&opts.ms)||lvl.ms);
 ms=order(ms);
 const moves=(S.log||[]).filter(x=>/^[a-h][1-8][a-h][1-8]/.test(x));
 const prev=moves.at(-2),last=moves.length?sq(moves.at(-1).slice(2,4)):-1;
 const pens=new Map(ms.map(m=>[m,penalty(m,s,prev)]));
 const margin=lvl.loss+.05;
 let done=null;
 for(let d=1;d<=lvl.depth;d++){
  canAbort=d>1;
  const cur=[];let best=-INF;
  for(const m of ms){
   const pen=pens.get(m);
   const al=best===-INF?-INF:best-margin+pen;
   let sc=child(m,s,d-1,al,INF,0,false);
   if(abort)break;
   const exact=sc>al;
   if(Math.abs(sc)<WIN/2)sc-=pen;
   cur.push([m,sc,exact]);if(exact&&sc>best)best=sc;
  }
  if(abort)break;
  cur.sort((a,b)=>(b[2]-a[2])||(b[1]-a[1]));
  done=cur;
  ms=cur.map(x=>x[0]);
  if(best>=WIN-100)break;
 }
 const top=done[0][1];
 if(Math.abs(top)>WIN/2)return unpack(done[0][0]);

 let cand=done.filter(x=>x[2]&&x[1]>=top-margin);
 const safe=cand.filter(x=>see(x[0],s)>=-lvl.blunder);
 if(safe.length&&(see(done[0][0],s)>=-lvl.blunder||top-safe[0][1]<1.5))cand=safe;

 const free=cand.filter(x=>x[1]>=top-.5&&A[victim(x[0])]&&see(x[0],s)>=2);
 if(free.length&&Math.random()<lvl.focus)return unpack(free[0][0]);

 if(!lvl.temp)return unpack(cand[0][0]);
 const val=cand.map(x=>x[1]+.35*lvl.habit*habit(x[0],s,last));
 const max=Math.max(...val);
 const w=val.map(v=>Math.exp((v-max)/lvl.temp));
 let r=Math.random()*w.reduce((a,b)=>a+b,0);
 for(let i=0;i<cand.length;i++){r-=w[i];if(r<=0)return unpack(cand[i][0]);}
 return unpack(pickRandom(cand)[0]);
}
