import {newState,moves,play,clockTick} from "./engine.js";

const PFX="blitzkrieg-chess-";
const ICE={iceServers:[{urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.l.google.com:19302"}]};
const OPT={serialization:"json",reliable:true};

export function joinRoom(o){
 let peer=null,dead=false,timers=[];
 const api={
  send(){},
  close(){dead=true;timers.forEach(t=>clearInterval(t));try{peer&&peer.destroy();}catch{}}
 };
 const status=t=>{if(!dead&&o.onStatus)o.onStatus(t);};
 const fail=t=>{if(dead)return;api.close();if(o.onClose)o.onClose(t);};
 const mk=id=>{
  const p=new Peer(id,{config:ICE,debug:1});
  p.on("disconnected",()=>{if(!dead&&!p.destroyed)try{p.reconnect();}catch{}});
  return p;
 };

 function host(p){
  let side=o.side;if(side==="r")side=Math.random()<.5?"w":"b";
  const S=newState(o.clock);S.started=false;S.host=side==="b"?"b":"w";
  const hc=S.host,conns=new Map();
  const pub=()=>{
   for(const[c,col]of conns)if(c.open)try{c.send({S,you:col});}catch{}
   o.onState(structuredClone(S),hc);
  };
  const tick=()=>{
   const n=S.n,l=S.log.length,ov=S.over;
   clockTick(S,Date.now());
   return S.n!==n||S.log.length!==l||S.over!==ov;
  };
  const handle=(m,c)=>{
   if(!m||typeof m!=="object")return;
   const now=Date.now();
   tick();
   const pl=c==="w"||c==="b";
   if(m.t==="move"&&!S.over&&S.started&&c===S.turn&&Number.isInteger(m.from)&&Number.isInteger(m.to)&&S.b[m.from]?.c===c&&moves(S.b,m.from).includes(m.to))play(S,m.from,m.to,now);
   else if(m.t==="resign"&&pl&&!S.over)S.over=(c==="w"?"White":"Black")+" resigned. "+(c==="w"?"Black":"White")+" wins.";
   else if(m.t==="draw"&&pl&&!S.over){if(S.draw&&S.draw!==c)S.over="Draw by agreement.";else S.draw=c;}
   pub();
  };
  api.send=m=>handle(m,hc);
  p.on("connection",c=>{
   const taken=[hc,...conns.values()],free=["w","b"].filter(x=>!taken.includes(x)),col=free[0]||"s";
   conns.set(c,col);
   if(col!=="s"&&!S.started){S.started=true;S.tl=Date.now();}
   c.on("open",pub);
   c.on("data",m=>handle(m,col));
   const gone=()=>conns.delete(c);
   c.on("close",gone);c.on("error",gone);
  });
  timers.push(setInterval(()=>{if(tick())pub();},250));
  timers.push(setInterval(()=>{tick();pub();},1000)); // re-baseline client clocks, p2p so free
  pub();
 }

 function guest(){
  status("Connecting to host…");
  const p=peer=mk();
  p.on("error",e=>fail(e.type==="peer-unavailable"?"Room not found, the host is offline.":"Connection error: "+e.type));
  p.on("open",()=>{
   const c=p.connect(PFX+o.room,OPT);
   const to=setTimeout(()=>{if(!c.open)fail("Host not reachable. Reload and retry in a minute.");},15000);
   c.on("open",()=>{clearTimeout(to);api.send=m=>{if(c.open)c.send(m);};});
   c.on("data",m=>{if(m&&m.S&&!dead)o.onState(m.S,m.you);});
   c.on("close",()=>fail("Connection lost. The host closed the room. Press New game."));
   c.on("error",()=>fail("Connection lost. Press New game and rejoin the room."));
  });
 }


 const p=peer=mk(PFX+o.room);
 p.on("open",()=>{if(!dead)host(p);});
 p.on("error",e=>{
  if(e.type==="unavailable-id"){try{p.destroy();}catch{}guest();}
  else fail(e.type==="network"?"Can't reach the PeerJS signalling server.":"Connection error: "+e.type);
 });
 return api;
}
