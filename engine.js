export const opp=c=>c==="w"?"b":"w";
export const nm=i=>"abcdefgh"[i&7]+((i>>3)+1);
const inb=(r,f)=>r>=0&&r<8&&f>=0&&f<8;
const W=c=>c==="w"?"White":"Black";
export function setup(){
 const b=Array(64).fill(null),row="RNBQKBNR";
 for(let f=0;f<8;f++){b[f]={t:row[f],c:"w"};b[8+f]={t:"P",c:"w"};b[48+f]={t:"P",c:"b"};b[56+f]={t:row[f],c:"b"};}
 return b;
}
export function newState(clockOn){
 return {b:setup(),turn:"w",kc:{w:0,b:0},quiet:0,skips:{w:0,b:0},clk:{w:180000,b:180000},clockOn:!!clockOn,tl:Date.now(),log:[],over:null,win:null,last:null,n:0,started:true,draw:null};
}
export const epSq=(b,f,t)=>b[f]&&b[f].t==="P"&&(f&7)!==(t&7)&&(f>>3)!==(t>>3)&&!b[t]?(f&56)|(t&7):t;
export const isPromo=(b,f,t)=>!!b[f]&&b[f].t==="P"&&(t>>3)===(b[f].c==="w"?7:0);
export function moves(b,i){
 const p=b[i],r=i>>3,f=i&7,out=[];
 const add=(rr,ff,mode)=>{
  if(!inb(rr,ff))return false;const t=b[rr*8+ff];
  if(!t){if(mode!=="c")out.push(rr*8+ff);return true;}
  if(t.c!==p.c&&mode!=="m")out.push(rr*8+ff);
  return false;
 };
 const slide=ds=>{for(const[dr,df]of ds){let rr=r+dr,ff=f+df;while(add(rr,ff,"a")){rr+=dr;ff+=df;}}};
 const O=[[1,0],[-1,0],[0,1],[0,-1]],D=[[1,1],[1,-1],[-1,1],[-1,-1]];
 if(p.t==="R")slide(O);
 else if(p.t==="B")slide(D);
 else if(p.t==="Q")slide(O.concat(D));
 else if(p.t==="K")for(const[dr,df]of O.concat(D))add(r+dr,f+df,"a");
 else if(p.t==="N")for(const[dr,df]of[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]])add(r+dr,f+df,"a");
 if(p.t==="P"){
  const d=p.c==="w"?1:-1,st=p.c==="w"?1:6;
  const free=(rr,ff)=>inb(rr,ff)&&!b[rr*8+ff];
  if(free(r+d,f)){out.push((r+d)*8+f);if(r===st&&free(r+2*d,f))out.push((r+2*d)*8+f);}
  const friend=O.some(([dr,df])=>inb(r+dr,f+df)&&b[(r+dr)*8+f+df]&&b[(r+dr)*8+f+df].c===p.c);
  for(const df of[-1,1]){
   if(friend)add(r,f+df,"m");
   add(r+d,f+df,"c");
   if(p.c==="w"?r>1:r<6)add(r-d,f+df,"c");
   const side=inb(r,f+df)&&b[r*8+f+df];
   if(side&&side.c!==p.c&&free(r+d,f+df))out.push((r+d)*8+f+df);
  }
 }
 return out;
}
export const all=(b,c)=>{const o=[];b.forEach((p,i)=>{if(p&&p.c===c)moves(b,i).forEach(t=>o.push([i,t]));});return o;};
export const hasMoves=(b,c)=>b.some((p,i)=>p&&p.c===c&&moves(b,i).length);
export const kingHit=(b,c)=>{const k=b.findIndex(p=>p&&p.t==="K"&&p.c===c);return all(b,opp(c)).some(([x,y])=>epSq(b,x,y)===k);};
const stal=n=>W(n)+" has no legal moves. "+W(opp(n))+" wins.";

export function clockTick(S,now){
 if(!S.clockOn||S.over||!S.started)return;
 const dt=now-S.tl,c=S.turn;S.tl=now;S.clk[c]-=dt;
 if(S.clk[c]<=0){
  S.skips[c]=9;S.clk[c]+=60000;S.turn=opp(c);S.n++;
  S.log.push(W(c)+" is out of time and forfeits 10 turns");
  if(!hasMoves(S.b,S.turn)){S.over=stal(S.turn);S.win=opp(S.turn);}
 }
}
export function play(S,from,to,now,promo){
 const b=S.b,p=b[from],cs=epSq(b,from,to),cap=b[cs],me=S.turn,you=opp(me),up=isPromo(b,from,to);
 b[cs]=null;b[to]=p;b[from]=null;
 if(up)p.t=["R","B","N"].includes(promo)?promo:"N";
 S.n++;S.log.push(nm(from)+nm(to)+(cap?"x":"")+(up?"="+p.t:""));S.last=[from,to];S.draw=null;
 if(cap){S.quiet=0;S.clk[me]+=30000;}else S.quiet++;
 if(p.t==="K")S.kc[me]=cap||b.filter(x=>x&&x.c===me).length>6?0:S.kc[me]+1;
 const cnt=c=>b.filter(x=>x&&x.c===c).length;
 if(cap&&cap.t==="K"){S.over=W(me)+" captured the king and wins!";S.win=me;}
 else if(S.kc[me]>=10){S.over=W(me)+"'s king made 10 moves without a capture. "+W(you)+" wins.";S.win=you;}
 else if(cnt(you)===1&&b.some(x=>x&&x.c===you&&x.t==="K")){S.over=W(you)+" has only a king left. "+W(me)+" wins.";S.win=me;}
 else if(S.quiet>=100)S.over="Draw: fifty moves without a capture.";
 let n=you;
 if(!S.over&&S.skips[you]>0){S.skips[you]--;n=me;}
 S.turn=n;S.tl=now;
 if(!S.over&&!hasMoves(b,n)){S.over=stal(n);S.win=opp(n);}
}

const V={P:1,N:3,B:3,R:5,Q:9,K:0};
const mv=(b,f,t,pr)=>{const n=b.slice(),p={...n[f]};if(isPromo(b,f,t))p.t=pr||"R";n[epSq(b,f,t)]=null;n[t]=p;n[f]=null;return n;};
const ev=(b,c)=>{let s=0,k=0,e=0;for(const p of b)if(p){s+=(p.c===c?1:-1)*V[p.t];if(p.t==="K")p.c===c?k=1:e=1;}return !e?1e4:!k?-1e4:s;};
const sc=(b,f,t,c,pr)=>{
 const n=mv(b,f,t,pr);if(ev(n,c)>=1e4)return 1e4;
 const r=all(n,opp(c));if(!r.length)return ev(n,c);
 let m=1e5;for(const[x,y]of r)m=Math.min(m,ev(mv(n,x,y),c));return m;
};
export function review(b,f,t,promo){
 const c=b[f].c,L=all(b,c),up=isPromo(b,f,t)?promo||"N":undefined;
 const S=L.flatMap(([x,y])=>(isPromo(b,x,y)?["R","B","N"]:[undefined]).map(pr=>[sc(b,x,y,c,pr),x,y,pr])).sort((a,z)=>z[0]-a[0]);
 const pl=S.find(s=>s[1]===f&&s[2]===t&&s[3]===up)[0],best=S[0][0],loss=best-pl,next=S.find(s=>s[1]!==S[0][1]||s[2]!==S[0][2]),gap=next?best-next[0]:0;
 const n=mv(b,f,t,up),att=all(n,opp(c)).some(([x,y])=>epSq(n,x,y)===t);
 const out=k=>({k,best:loss>=.5?[S[0][1],S[0][2],S[0][3]]:null});
 if(L.length===1)return out("forced");
 if(loss>=3)return out("blunder");if(loss>=1.5)return out("mistake");if(loss>=.5)return out("inacc");
 if(loss===0&&gap>=2&&att&&V[b[f].t]>=3)return out("brill");
 if(loss===0&&gap>=2)return out("great");
 return out(loss===0?"best":"good");
}
export const analyze=(b,f,t,pr)=>review(b,f,t,pr).k;


export function danger(S,from,to,promo){
 const me=S.turn,you=opp(me),n=structuredClone(S),kIdx=(b,c)=>b.findIndex(p=>p&&p.t==="K"&&p.c===c);
 const k=S.b[from].t==="K"?from:kIdx(S.b,me);
 play(n,from,to,S.tl,promo);
 if(n.over)return n.win===you?{why:"kc",k,att:[]}:null;
 if(n.turn!==you)return null;
 const kn=kIdx(n.b,me),hits=all(n.b,you);
 const att=hits.filter(([x,y])=>epSq(n.b,x,y)===kn).map(([x])=>x);
 if(att.length)return{why:"king",k,att};
 const mine=n.b.map((p,i)=>p&&p.c===me&&p.t!=="K"?i:-1).filter(i=>i>=0);
 if(mine.length===1){const a=hits.filter(([x,y])=>epSq(n.b,x,y)===mine[0]).map(([x])=>x);if(a.length)return{why:"lone",k,att:a};}
 return null;
}
