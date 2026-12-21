import {botMove} from "./bot.js";
onmessage=e=>{
 const {id,S,lvl}=e.data;
 let m=null;
 try{m=botMove(S,lvl);}catch(err){m=null;}
 postMessage({id,m});
};
