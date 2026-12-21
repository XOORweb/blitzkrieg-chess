import {DurableObject} from "cloudflare:workers";
import {newState,moves,play,clockTick} from "../engine.js";

export class Room extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);
  ctx.blockConcurrencyWhile(async()=>{this.S=(await ctx.storage.get("S"))||null;});
 }
 save(){return this.ctx.storage.put("S",this.S);}
 bcast(){
  for(const w of this.ctx.getWebSockets()){
   try{w.send(JSON.stringify({S:this.S,you:w.deserializeAttachment()?.c}));}catch{}
  }
 }
 async fetch(req){
  if(req.headers.get("Upgrade")!=="websocket")return new Response("ok");
  const u=new URL(req.url),[client,server]=Object.values(new WebSocketPair());
  const taken=this.ctx.getWebSockets().map(w=>w.deserializeAttachment()?.c);
  if(!this.S){
   let side=u.searchParams.get("side");if(side==="r")side=Math.random()<.5?"w":"b";
   this.S=newState(u.searchParams.get("clock")==="1");this.S.started=false;this.S.host=side==="b"?"b":"w";
  }
  const free=["w","b"].filter(x=>!taken.includes(x));
  const c=taken.length===0?this.S.host:(free[0]||"s");
  this.ctx.acceptWebSocket(server);server.serializeAttachment({c});
  const cs=[...taken,c];
  if(cs.includes("w")&&cs.includes("b")&&!this.S.started){this.S.started=true;this.S.tl=Date.now();}
  await this.save();this.bcast();
  return new Response(null,{status:101,webSocket:client});
 }
 async webSocketMessage(ws,raw){
  let m;try{m=JSON.parse(raw);}catch{return;}
  const S=this.S,c=ws.deserializeAttachment()?.c,now=Date.now();
  if(!S)return;
  const n=S.n;
  clockTick(S,now);
  if(m.t==="sync"){
 if(S.n!==n)await this.save();
 this.bcast();return;
}
  const pl=c==="w"||c==="b";
  if(m.t==="move"&&!S.over&&S.started&&c===S.turn&&Number.isInteger(m.from)&&Number.isInteger(m.to)&&S.b[m.from]?.c===c&&moves(S.b,m.from).includes(m.to))play(S,m.from,m.to,now,m.promo);
  else if(m.t==="resign"&&pl&&!S.over)S.over=(c==="w"?"White":"Black")+" resigned. "+(c==="w"?"Black":"White")+" wins.";
  else if(m.t==="draw"&&pl&&!S.over){if(S.draw&&S.draw!==c)S.over="Draw by agreement.";else S.draw=c;}
  await this.save();this.bcast();
 }
 webSocketClose(ws){ws.close();}
}

export default {
 fetch(req,env){
  const m=new URL(req.url).pathname.match(/^\/ws\/([a-z0-9-]{1,12})$/);
  if(!m)return new Response("Blitzkrieg rooms",{status:200});
  return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
 }
};
