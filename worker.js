// Introduces players in a room to each other. Game traffic never goes through here.
import {DurableObject} from "cloudflare:workers";

export class Room extends DurableObject{
 async fetch(req){
  const key=new URL(req.url).searchParams.get("key")||"";
  let host=this.ctx.getWebSockets("host")[0];
  if(host&&host.deserializeAttachment().key===key){host.close(1000,"replaced");host=null;}
  const [client,server]=Object.values(new WebSocketPair());
  const id=crypto.randomUUID(),role=host?"guest":"host";
  this.ctx.acceptWebSocket(server,[role,id]);
  server.serializeAttachment({id,role,key});
  server.send(JSON.stringify({role}));
  return new Response(null,{status:101,webSocket:client});
 }
 webSocketMessage(ws,data){
  if(typeof data!=="string"||data.length>20000)return;
  let m;try{m=JSON.parse(data);}catch{return;}
  const me=ws.deserializeAttachment();
  const to=me.role==="host"?this.ctx.getWebSockets(String(m.to))[0]:this.ctx.getWebSockets("host")[0];
  try{to?.send(JSON.stringify({from:me.id,sdp:m.sdp}));}catch{}
 }
 webSocketClose(ws){try{ws.close();}catch{}}
}

export default{
 fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname!=="/ws"||req.headers.get("Upgrade")!=="websocket")return env.ASSETS.fetch(req);
  const room=u.searchParams.get("room");
  if(!room||room.length>32)return new Response("bad room",{status:400});
  return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
 }
};
