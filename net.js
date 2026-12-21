import {newState,moves,play,clockTick} from "./engine.js";

const ICE={iceServers:[{urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.l.google.com:19302"}]};

export function joinRoom(o){
 let ws=null,dead=false,hosting=false,timers=[],onSignal=null;
 const pcs=new Set(),key=Math.random().toString(36).slice(2);
 const api={
  send(){},
  close(){dead=true;timers.forEach(t=>clearTimeout(t));try{ws&&ws.close();}catch{}pcs.forEach(p=>p.close());}
 };
 const status=t=>{if(!dead&&o.onStatus)o.onStatus(t);};
 const fail=t=>{if(dead)return;api.close();if(o.onClose)o.onClose(t);};
 const signal=m=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(m));};
 const mkpc=()=>{const p=new RTCPeerConnection(ICE);pcs.add(p);return p;};
 const full=p=>new Promise(res=>{
  const done=()=>res(p.localDescription);
  if(p.iceGatheringState==="complete")return done();
  p.addEventListener("icegatheringstatechange",()=>{if(p.iceGatheringState==="complete")done();});
  timers.push(setTimeout(done,3000));
 });

 function host(){
  let side=o.side;if(side==="r")side=Math.random()<.5?"w":"b";
  let S=newState(o.clock);S.started=false;S.host=side==="b"?"b":"w";
  let hc=S.host;const conns=new Map();
  const pub=()=>{
   for(const[c,col]of conns)if(c.readyState==="open")try{c.send(JSON.stringify({S,you:col}));}catch{}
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
   if(m.t==="move"&&!S.over&&S.started&&c===S.turn&&Number.isInteger(m.from)&&Number.isInteger(m.to)&&S.b[m.from]?.c===c&&moves(S.b,m.from).includes(m.to))play(S,m.from,m.to,now,m.promo);
   else if(m.t==="resign"&&pl&&!S.over)S.over=(c==="w"?"White":"Black")+" resigned. "+(c==="w"?"Black":"White")+" wins.",S.win=c==="w"?"b":"w";
   else if(m.t==="draw"&&pl&&!S.over){if(S.draw&&S.draw!==c)S.over="Draw by agreement.";else S.draw=c;}
   else if(m.t==="rematch"&&pl&&S.over){
    if(S.rm&&S.rm!==c){
     // both agreed: fresh board, players swap colours
     const flipC=x=>x==="w"?"b":x==="b"?"w":x;
     hc=flipC(hc);for(const[k,v]of conns)conns.set(k,flipC(v));
     S=newState(o.clock);S.host=hc;
    }else S.rm=c;
   }
   pub();
  };
  api.send=m=>handle(m,hc);
  api.send=m=>handle(m,hc);
  onSignal=async({from,sdp})=>{
   const pc=mkpc();let dc=null;
   const gone=()=>{if(dc){if(S.rm&&S.rm===conns.get(dc)){S.rm=null;pub();}conns.delete(dc);}pcs.delete(pc);pc.close();};
   pc.onconnectionstatechange=()=>{if(["failed","closed"].includes(pc.connectionState))gone();};
   pc.ondatachannel=e=>{
    dc=e.channel;
    const taken=[hc,...conns.values()],col=["w","b"].find(x=>!taken.includes(x))||"s";
    conns.set(dc,col);
    if(col!=="s"&&!S.started){S.started=true;S.tl=Date.now();}
    dc.onmessage=ev=>{try{handle(JSON.parse(ev.data),col);}catch{}};
    dc.onclose=gone;
    if(dc.readyState==="open")pub();else dc.onopen=pub;
   };
   try{
    await pc.setRemoteDescription(sdp);
    await pc.setLocalDescription(await pc.createAnswer());
    signal({to:from,sdp:await full(pc)});
   }catch{gone();}
  };
  timers.push(setInterval(()=>{if(tick())pub();},250));
  timers.push(setInterval(()=>{tick();pub();},1000));
  pub();
 }

 async function guest(){
  status("Connecting to host…");
  const pc=mkpc(),dc=pc.createDataChannel("game");
  const to=setTimeout(()=>fail("Host not reachable. Reload and retry in a minute."),20000);
  timers.push(to);
  dc.onopen=()=>{
   clearTimeout(to);
   api.send=m=>{if(dc.readyState==="open")dc.send(JSON.stringify(m));};
   ws.close();
  };
  dc.onmessage=e=>{const m=JSON.parse(e.data);if(m&&m.S&&!dead)o.onState(m.S,m.you);};
  dc.onclose=()=>fail("Connection lost. The host closed the room. Press New game.");
  onSignal=m=>{if(m.sdp)pc.setRemoteDescription(m.sdp).catch(()=>fail("Connection error. Press New game."));};
  await pc.setLocalDescription(await pc.createOffer());
  signal({sdp:await full(pc)});
 }

 function open(){
  ws=new WebSocket(location.origin.replace(/^http/,"ws")+"/ws?room="+encodeURIComponent(o.room)+"&key="+key);
  ws.onmessage=e=>{
   const m=JSON.parse(e.data);
   if(m.role==="host"){if(!hosting){hosting=true;host();}}
   else if(m.role==="guest"){if(hosting)ws.close();else guest();}
   else if(onSignal)onSignal(m);
  };
  ws.onclose=()=>{
   if(dead)return;
   if(hosting)timers.push(setTimeout(open,2000));
   else if(![...pcs].some(p=>p.connectionState==="connected"))fail("Can't reach the room server.");
  };
 }
 open();
 return api;
}
