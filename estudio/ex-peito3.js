import {V,m,m3,par,esp,empe,deitado,decostas,costas,pe,dupla,palma,rampa,naBarriga} from "./kit.js";
const H=(A,b,r)=>{for(const s of["L","R"])A.halter(b.ult[s].mao,b.ult[s].g,r);};
const ang30=()=>[{c:V(.15,.45,0),a:V(.15,.45,-1),b:V(.15,.45+Math.tan(Math.PI/6),-1),t:"30°",r:120,k:66}];
export default [
/** os halteres saem de baixo, ao lado das costelas, e sobem em diagonal até o alto do peito */
{id:"supino-baixo-para-cima-halteres",cam:[60,14],mus:["peitosup"],seta:["L"],f:(t)=>{const T=costas(30);return{pose:{...deitado({enc:30}),maos:par({ub:m3(T(.40,-.90,-.16),T(.44,-.30,.80),T(.10,.18,.98),t),fa:m([.0,1,.16],[-.20,1,-.04],t),g:[-.12,0,-1]})},monta(A,b){A.banco({enc:30,sobe:8});H(A,b,.068);return{ang:ang30()};}};}},
{id:"supino-chao-halteres",cam:[58,17],larg:1.7,mus:["peito"],seta:["L"],f:(t)=>({pose:{assenta:true,...decostas({z:.10}),maos:par({ub:m([.74,-.20,.64],[.12,1,.04],t),fa:m([.02,1,0],[-.17,1,0],t),g:[-1,0,.12]})},monta(A,b){A.tapete({z:-.10,comp:1.7,larg:.8});H(A,b,.068);return{};}})},
{id:"supino-unilateral-halter",so:1,cam:[56,16],mus:["peito"],seta:["L"],f:(t)=>{const T=costas(0);return{pose:{...deitado({enc:0}),maos:{L:{ub:m(T(.82,-.52,-.12),[.12,1,.03],t),fa:m([.02,1,0],[-.08,1,0],t),g:[-1,0,.12]},R:naBarriga()}},monta(A,b){A.banco({enc:0});A.halter(b.ult.L.mao,b.ult.L.g,.068);return{};}};}},
{id:"supino-neutro-halteres",cam:[60,16],mus:["peito","triceps"],seta:["L"],f:(t)=>{const T=costas(0);return{pose:{...deitado({enc:0}),maos:par({ub:m(T(.36,-.90,-.22),[.10,1,.04],t),fa:m([.02,1,.02],[-.08,1,0],t),g:[0,0,-1]})},monta(A,b){A.banco({enc:0});H(A,b,.068);return{};}};}},
{id:"crossover-alternado",cam:[14,7],mus:["peitoinf"],seta:["L"],f:(t)=>{const T=pe(14),fim={ub:T(.22,-.72,.68),fa:T(-.36,-.62,.7),g:[0,.6,.8]};return{pose:{...empe({inc:14,passo:.16,y:.93}),maos:{L:{ub:m(T(.93,.18,-.1),fim.ub,t),fa:m(T(.86,.30,.40),fim.fa,t),g:fim.g},R:esp(fim)}},monta(A,b){const r=dupla(A,b,{alt:1.98,z:-.3,txt:"Polia alta"});r.rot.push(["Mão parada",b.ult.R.mao,-190,90]);return r;}};}},
/** mãos na borda do banco, ao lado do peito quando ele chega embaixo */
{id:"flexao-maos-elevadas",cam:[70,10],larg:1.5,mus:["peitoinf","triceps"],seta:[(r,b)=>b.mundoP("spine02").add(V(0,.17,0))],f:(t)=>{const zh=-.95+1.13;return{pose:{...rampa({a:m(42,23,t),zp:-.95}).pose,maos:par(palma(.25,zh,{y:.468,cot:[.7,.1,-1]}))},monta(A){A.banco({giro:90,x:.25,z:zh+.045,enc:0});return{};}};}},
].map((e)=>({k:32,...e}));
