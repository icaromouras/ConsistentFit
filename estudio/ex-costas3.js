import {V,m,m3,par,empe,dobra,sentado,bruco,pe,dupla,uma,maosDe} from "./kit.js";
const H=(A,b,r)=>{for(const s of["L","R"])A.halter(b.ult[s].mao,b.ult[s].g,r);};
/** seta em cima da escápula, indo para a coluna; `inc` = inclinação do tronco */
const escapula=(k,inc)=>(r,b)=>b.mundoP("spine02").add(V(...pe(inc)(k*m(.24,.07,r.t),.02,-.15)));
export default [
{id:"retracao-escapular-inclinado",topo:.12,leg:["Ombros soltos","Escápulas juntas",.5,.07],cam:[180,36],mus:["romb"],seta:[escapula(1,58),escapula(-1,58)],f:(t)=>({pose:{...bruco({enc:32}),ombro:{sobe:m(4,-2,t),frente:m(20,-20,t)},maos:par({ub:[.20,-1,.02],fa:[.10,-1,.04],g:[-.1,0,1]})},monta(A,b){A.banco({enc:32,giro:180});H(A,b,.055);return{};}})},
{id:"puxada-cruzada-polia",cam:[158,10],mus:["dorsal"],seta:["L","R"],f:(t)=>{const mao=(k)=>({p:m3([-k*.135,1.53,k>0?.26:.17],[k*.34,1.52,.26],[k*.40,1.08,.12],t),g:[0,0,-1],cot:[k*.9,-.7,-.1]});return{pose:{...sentado({alt:.45,pes:.17,frente:.42}),cabeca:[-4,0],ombro:{sobe:m(26,0,t),frente:m(6,0,t)},maos:{L:mao(1),R:mao(-1)}},monta(A,b){A.banco({giro:90,x:.25,z:.08,enc:0});return dupla(A,b,{alt:1.98,z:.72,x:1.15,cruz:true,txt:"Polia alta"});}};}},
{id:"remada-curvada-halteres",cam:[58,8],mus:["dorsal","romb"],seta:["L"],f:(t)=>({pose:{...dobra({inc:50,y:.86,tras:.22,afast:.14}),cabeca:[-16,0],maos:par({ub:m([.10,-1,.08],[.30,.30,-.92],t),fa:m([0,-1,.08],[0,-1,.12],t),g:m([-.35,0,1],[-.05,0,1],t)})},monta(A,b){H(A,b,.064);return{};}})},
{id:"encolhimento-polia",luz:1.5,cam:[44,8],mus:["trap"],seta:["L"],guia:1,f:(t)=>({pose:{...empe({y:.955,inc:2}),ombro:{sobe:m(-3,24,t),frente:2},maos:par({ub:[.12,-1,.14],fa:[-.04,-1,.18],g:[-1,0,0],fixa:1})},monta(A,b){const r=uma(A,{z:.80,giro:180,alt:.14,txt:"Polia baixa",dx:0});A.barraCabo(...maosDe(b),r.o);return r;}})},
].map((e)=>({k:32,...e}));
