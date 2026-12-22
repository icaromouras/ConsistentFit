import {V,v,m,par,empe,deitado,costas,pe,sag,dupla} from "./kit.js";
const ang=(enc,x=.15,z=0,alt=.45)=>enc?[{c:V(x,alt,z),a:V(x,alt,z-1),b:V(x,alt+Math.tan(enc*Math.PI/180),z-1),t:enc+"°",r:120,k:66}]:[];
const supH=(id,enc,mus,cam)=>({id,cam,mus,seta:["L"],f:(t)=>{const T=costas(enc);return{pose:{...deitado({enc}),maos:par({ub:m(T(.82,-.52,-.12),[.12,1,0].map((x,i)=>x*.97+T(0,0,.03)[i]),t),fa:m([.02,1,0],[-.17,1,0],t),g:[-1,0,.12]})},monta(A,b){A.banco({enc,sobe:enc?8:0});for(const s of["L","R"])A.halter(b.ult[s].mao,b.ult[s].g,.068);return{ang:ang(enc)};}}}});
const cruH=(id,enc,mus,cam)=>({id,cam,mus,seta:["L","R"],f:(t)=>{const T=costas(enc);return{pose:{...deitado({enc}),maos:par({ub:m(T(.97,-.22,-.05),T(.30,-.05,.95),t),fa:m([.74,.62,.0],[-.20,.98,0],t),g:T(0,1,0)})},monta(A,b){A.banco({enc,sobe:enc?8:0});for(const s of["L","R"])A.halter(b.ult[s].mao,b.ult[s].g);return{ang:ang(enc)};}}}});
const supS=(id,enc,mus,cam,zb,y0,y1,x=.40)=>({id,cam,mus,seta:["bar"],f:(t)=>{const y=m(y1,y0,t);return{pose:{...deitado({enc}),maos:par({p:[x,y,zb],g:[-1,0,0],cot:x<.3?[.5,-.6,1]:[1,-.7,.55]})},monta(A,b){A.banco({enc,sobe:enc?8:0});A.smith({z:zb,y,abre:1});return{barra:V(.62,y,zb),ang:ang(enc)};}}}});
export {supS};
export default [
supS("supino-inclinado-smith",30,["peitosup"],[58,12],-.33,.92,1.36),
supH("supino-inclinado-halteres",30,["peitosup"],[60,14]),
cruH("crucifixo-inclinado-halteres",30,["peitosup"],[28,20]),
{id:"crucifixo-inclinado-polia",cam:[24,20],mus:["peitosup"],seta:["L","R"],f:(t)=>{const enc=30,T=costas(enc);return{pose:{...deitado({enc}),maos:par({ub:m(T(.98,-.2,-.05),T(.34,-.05,.94),t),fa:m(T(.86,-.1,.5),T(-.36,.02,.93),t),g:T(0,1,0)})},monta(A,b){A.banco({enc,sobe:8});const r=dupla(A,b,{alt:.14,z:-.35,x:1.25,txt:"Polia baixa"});return{...r,ang:ang(enc)};}}}},
{id:"supino-inclinado-polia",cam:[40,16],mus:["peitosup"],seta:["L","R"],f:(t)=>{const enc=30,T=costas(enc);return{pose:{...deitado({enc}),maos:par({ub:m(T(.80,-.55,-.1),T(.26,0,.96),t),fa:m(T(-.05,.2,1),T(-.33,.1,.94),t),g:[-1,0,0]})},monta(A,b){A.banco({enc,sobe:8});const r=dupla(A,b,{alt:.14,z:-.45,x:1.2,txt:"Polia baixa"});return{...r,ang:ang(enc)};}}}},
{id:"crossover-baixa",cam:[14,7],mus:["peitosup"],seta:["L","R"],f:(t)=>{const T=pe(4);return{pose:{...empe({inc:4,passo:.16,y:.93}),maos:par({ub:m(T(.62,-.78,-.1),T(.20,.02,1),t),fa:m(T(.62,-.70,.42),T(-.36,.36,.88),t),g:m([-.5,.6,.6],[-.1,.9,.3],t)})},monta:(A,b)=>dupla(A,b,{alt:.14,z:-.35,txt:"Polia baixa"})}}},
supS("supino-reto-smith",0,["peito"],[58,12],-.40,.78,1.15),
supH("supino-reto-halteres",0,["peito"],[60,14]),
cruH("crucifixo-reto-halteres",0,["peito"],[28,24]),
{id:"crucifixo-reto-polia",cam:[24,24],mus:["peito"],seta:["L","R"],f:(t)=>{const T=costas(0);return{pose:{...deitado({enc:0}),maos:par({ub:m(T(.98,-.2,-.05),T(.34,-.05,.94),t),fa:m(T(.88,-.1,.46),T(-.36,.02,.93),t),g:T(0,1,0)})},monta(A,b){A.banco({enc:0});return dupla(A,b,{alt:.14,z:-.42,x:1.25,txt:"Polia baixa"});}}}},
{id:"crossover-media",cam:[14,7],mus:["peito"],seta:["L","R"],f:(t)=>{const T=pe(8);return{pose:{...empe({inc:8,passo:.16,y:.93}),maos:par({ub:m(T(.97,-.12,-.12),T(.26,-.22,.95),t),fa:m(T(.90,-.05,.42),T(-.42,-.10,.9),t),g:[0,1,0]})},monta:(A,b)=>dupla(A,b,{alt:1.3,z:-.35,txt:"Polia no peito"})}}},
{id:"supino-polia-em-pe",cam:[42,8],mus:["peito"],seta:["L"],f:(t)=>{const T=pe(8);return{pose:{...empe({inc:8,passo:.18,y:.92}),maos:par({ub:m(T(.72,-.52,-.42),T(.26,-.22,.95),t),fa:m(T(.0,-.12,1),T(-.28,-.12,.95),t),g:[-1,.1,0]})},monta:(A,b)=>dupla(A,b,{alt:1.2,z:-.75,x:.95,txt:"Polia no peito",ro:1})}}},
{id:"crossover-alta",cam:[14,7],mus:["peitoinf"],seta:["L","R"],f:(t)=>{const T=pe(14);return{pose:{...empe({inc:14,passo:.16,y:.93}),maos:par({ub:m(T(.93,.18,-.1),T(.22,-.72,.68),t),fa:m(T(.86,.30,.40),T(-.36,-.62,.7),t),g:m([0,.6,.8],[0,.6,.8],t)})},monta:(A,b)=>dupla(A,b,{alt:1.98,z:-.3,txt:"Polia alta"})}}},
];
