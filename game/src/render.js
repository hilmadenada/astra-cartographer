import {
  BOSS, CODEX, DIFFICULTY_ORDER, FONT, PALETTE, SHIP, SPEEDRUN, SUN,
  TITLE_CONTINUE, UPGRADES, VIEW, WORLD, flarePhase,
} from './config.js';
import { CRAFT_TRACKS } from './upgrades.js';

export const SCREEN_TITLE='title';
export const SCREEN_PLAY='play';
export const SCREEN_PAUSED='paused';
export const SCREEN_OVER='over';
export const SCREEN_WIN='win';

const TAU=Math.PI*2;
const SX=980;
const TH=38;

function rb(c,x,y,w,h,r){
  c.beginPath();
  c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);
  c.arcTo(x,y,x+w,y,r);
  c.closePath();
}
function RB(c,f,x,y,w,h,r){c.fillStyle=f;rb(c,x,y,w,h,r);c.fill();}

function CL(t){
  const m=Math.floor(t/60);
  const s=Math.floor(t%60);
  return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}

function FC(s){return s.planets.filter((p)=>p.discovered).length+(s.planetsOther||[]).filter((p)=>p.discovered).length;}

function MT(c,x,y,w,h,f,col,bg){
  RB(c,bg||'rgba(255,255,255,.12)',x,y,w,h,h/2);
  if(f>0){
  RB(c,col,x,y,Math.max(h,w*Math.min(1,f)),h,h/2);
  }
}

export function createRenderer(canvas){
  const c=canvas.getContext('2d');
  const BP=()=>c.beginPath();
  const CK=()=>c.stroke();
  const MV=(x,y)=>c.moveTo(x,y);
  const LT=(x,y)=>c.lineTo(x,y);
  const CF=()=>c.fill();
  const WA=withA;
  const {text:TX,muted:MU,accent:AC,gold:GD,green:GN,red:RD,orange:OR}=PALETTE;
  const {panel:PN,panelEdge:PE,log:LG,space:SP,space2:S2,flame:FM}=PALETTE;
  const VW=VIEW.width;
  const VH=VIEW.height;
  const C7='#7df9ff';
  const C9='#ffd166';
  const SN=Math.sin;
  const CS=Math.cos;
  const HP=Math.hypot;
  const AT=Math.atan2;
  const MX=Math.max;
  const PI=Math.PI;
  const MF=Math.floor;
  const MN=Math.min;
  const MR=Math.round;
  const MC=Math.ceil;
  canvas.width=VW;
  canvas.height=VH;
  let jx=0;
  let jy=0;

  function WP(v,m){
  v%=m;
  return v<0?v+m:v;
  }
  function PJ(s,x,y){
  return {x:x-s.camera.x+jx,y:y-s.camera.y+jy};
  }
  function withA(h,a){
  const r=parseInt(h.slice(1,3),16);
  const g=parseInt(h.slice(3,5),16);
  const b=parseInt(h.slice(5,7),16);
  return 'rgba('+r+', '+g+', '+b+', '+a+')';
  }
  function F(w,s){
  return (w?w+' ':'')+s+'px '+FONT;
  }
  const f81=F(800,11);
  const f01=F('',11);
  const f74=F(700,14);
  const f71=F(700,11);
  const f72=F(700,12);
  function T(t,x,y,f,fill){
  c.font=f;
  FL(fill||TX);
  c.fillText(t,x,y);
  }
  function D(x,y,r){
  BP();
  c.arc(x,y,r,0,TAU);
  CF();
  }
  function K(x,y,r){
  A(x,y,r,0,TAU);
  }
  function G(x,y,r0,r1,st){
  const g=c.createRadialGradient(x,y,r0,x,y,r1);
  for(const stop of st)g.addColorStop(stop[0],stop[1]);
  return g;
  }
  function L(x0,y0,x1,y1,st){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(const stop of st)g.addColorStop(stop[0],stop[1]);
  return g;
  }
  function DL(a,x,y,s,k){
  for(const d of a){
  BP();
  c.arc(x+d[0]*s,y+d[1]*s,d[2]*s*k,0,TAU);
  CF();
  }
  }
  function FD(f,x,y,r){
  FL(f);
  D(x,y,r);
  }
  function FR(f,x,y,w,h){
  FL(f);
  c.fillRect(x,y,w,h);
  }
  function TC(t,x,y,f,fill){
  TA('center');
  T(t,x,y,f,fill);
  TA('left');
  }
  function RT(x,y,a,sc,f){
  c.save();
  c.translate(x,y);
  c.rotate(a);
  if(sc&&sc!==1)c.scale(sc,sc);
  f();
  c.restore();
  }
  function A(x,y,r,a,b){
  BP();
  c.arc(x,y,r,a,b);
  CK();
  }
  function LN(x0,y0,x1,y1){
  BP();
  MV(x0,y0);
  LT(x1,y1);
  CK();
  }
  function SL(st,w){
  SS(st);
  c.lineWidth=w;
  }
  function GL(x,y,r0,r1,st,r){
  FD(G(x,y,r0,r1,st),x,y,r);
  }
  function NB(x,y,r,a0,a1,cc){
  FR(G(x,y,10,r,[[0,'rgba('+cc+', '+a0+')'],[.45,'rgba('+cc+', '+a1+')'],[1,'rgba('+cc+', 0)']]),x-r,y-r,r*2,r*2);
  }
  function GA(v){c.globalAlpha=v;}
  function SD(a){c.setLineDash(a);}
  function SS(v){c.strokeStyle=v;}
  function LO(v){c.lineDashOffset=v;}
  function TA(v){c.textAlign=v;}
  function TB(v){c.textBaseline=v;}
  function FS(f,fill){c.font=f;FL(fill);}
  function DM(a){
  BP();
  MV(a[0][0],a[0][1]);
  for(let i=1;i<a.length;i++)LT(a[i][0],a[i][1]);
  c.closePath();
  CF();
  }
  function DK(st,w,d,x,y,r,o){
  SL(st,w);
  SD(d);
  if(o!==undefined)LO(o);
  K(x,y,r);
  SD([]);
  }
  function AR(st,w,x,y,r,a,b){SL(st,w);A(x,y,r,a,b);}
  function OFF(x,y,m){return x<-m||x>VW+m||y<-m||y>VH+m;}
  function PL(a,x,y,s){
  for(const l of a){
  BP();
  MV(x+l[0][0]*s,y+l[0][1]*s);
  for(let k=1;k<l.length;k++)LT(x+l[k][0]*s,y+l[k][1]*s);
  CK();
  }
  }
  function MW(t){return c.measureText(t).width;}
  function FL(v){c.fillStyle=v;}
  function WX(x,y){
  BP();
  MV(x-18,y);
  LT(x-6,y);
  MV(x+6,y);
  LT(x+18,y);
  MV(x,y-18);
  LT(x,y-6);
  MV(x,y+6);
  LT(x,y+18);
  CK();
  }

  function CR(t,x,y,s,c1,c2){
  for(const C0 of t.craters||[]){
  FD(c1,x+(C0[0]+.03)*s,y+(C0[1]+.04)*s,C0[2]*s);
  FD(c2,x+C0[0]*s,y+C0[1]*s,C0[2]*s*.8);
  }
  }
  function BD(t,x,y,s,hi,lo){
  for(const B0 of t.bands||[]){
  FL((B0[3]?hi:lo)+B0[2]+')');
  BP();
  c.ellipse(x,y+B0[0]*s,s*1.05,B0[1]*s,0,0,TAU);
  CF();
  }
  }
  const ground={
  lava(t,x,y,s){
    SL('rgba(255,220,120,.85)',2);
    PL(t.cracks||[],x,y,s);
    FL('rgba(0,0,0,.25)');
    DL(t.dark||[],x,y,s,1);
  },
  dust(t,x,y,s){
    BD(t,x,y,s,'rgba(255,255,255,','rgba(0,0,0,');
    FL('rgba(0,0,0,.16)');
    DL(t.dark||[],x,y,s,1);
  },
  ocean(t,x,y,s){
    const V0=t.vortex||[0,0,0];
    SS('rgba(190,255,220,.65)');
    for(let arm=0;arm<3;arm++){
      c.lineWidth=4-arm;
      A(x+V0[0]*s,y+V0[1]*s,s*(.24+arm*.2),V0[2]+arm*2.1,V0[2]+arm*2.1+3.4);
    }
    FD('rgba(220,255,235,.9)',x+V0[0]*s,y+V0[1]*s,s*.09);
    FL('rgba(190,255,220,.8)');
    DL(t.dots||[],x,y,s,1);
  },
  gas(t,x,y,s){
    BD(t,x,y,s,'rgba(255, 240, 200, ','rgba(120, 70, 20, ');
    if(t.storm){
      FL('rgba(120,70,20,.30)');
      BP();
      c.ellipse(x+t.storm[0]*s,y+t.storm[1]*s,t.storm[2]*s,t.storm[3]*s,0,0,TAU);
      CF();
    }
  },
  ice(t,x,y,s){
    CR(t,x,y,s,'rgba(70,110,150,.55)','rgba(255,255,255,.6)');
  },
  spore(t,x,y,s){
    FL('rgba(230,180,255,.25)');
    DL(t.dots||[],x,y,s,2.4);
    FL('rgba(230,180,255,.85)');
    DL(t.dots||[],x,y,s,1);
  },
  relic(t,x,y,s){
    CR(t,x,y,s,'rgba(0,0,0,.35)','rgba(255,255,255,.22)');
    SL('rgba(90,90,90,.6)',2);
    for(const k of t.rings||[])K(x,y,s*k);
    FD('rgba(60,60,60,.5)',x,y,s*.14);
  },
  other(t,x,y,s){
    FD('rgba(0,0,0,.18)',x-s*.3,y+s*.2,s*.28);
  },
  };

  function pG(P0,SC){
  const s=P0.size;
  c.save();
  BP();
  c.arc(SC.x,SC.y,s,0,TAU);
  c.clip();
  (ground[P0.kind]||ground.other)(P0.tex||{},SC.x,SC.y,s);
  c.restore();
  }

  function SK(s){
  const cm=s.camera;
  const tm=s.time;
  const cx=cm.x;
  const cy=cm.y;
  FR(L(0,0,0,VH,[[0,S2],[1,SP]]),0,0,VW,VH);
  for(const n of s.nebulae||[]){
    const nx=(n.x+200-cx*.05+tm*n.drift)%(VW+200)-100;
    const ny=(n.y+200-cy*.05)%(VH+200)-100;
    NB(nx,ny,n.r,n.a,n.a*.85,n.c);
    const lr=n.r*.7;
    const lx=nx+n.r*.3;
    const ly=ny-n.r*.2;
    NB(lx,ly,lr,n.a*.8,n.a*.6,n.c);
  }
  for(const m of s.dust||[]){
    const x=WP(m.x-cx*.1+tm*m.drift,VW);
    const y=WP(m.y-cy*.1,VH);
    GA(m.a*(.7+.3*SN(tm*.6+m.tw)));
    FD('#aebfe8',x,y,m.size);
  }
  GA(1);
  for(const t of s.starsFar||[]){
    const x=WP(t.x-cx*.06,VW);
    const y=WP(t.y-cy*.06,VH);
    const tw=.4+.3*SN(tm*.9+t.tw);
    GA(tw*.38);
    FD('#dfe8ff',x,y,t.size);
  }
  GA(1);
  for(const t of s.stars){
    const px=.15+t.layer*.22;
    const x=WP(t.x-cx*px,VW);
    const y=WP(t.y-cy*px,VH);
    const tw=.55+.45*SN(tm*1.5+t.tw);
    GA(tw*(.5+t.layer*.25));
    FR(t.layer===2?'#cfe0ff':'#ffffff',x,y,t.size,t.size);
  }
  GA(1);
  const discs=[[1050,90,14],[240,400,10]];
  for(const d of discs){
    const x=(d[0]-cx*.05)%(VW+200)-100;
    const y=(d[1]-cy*.05)%(VH+120)-60;
    RT(x,y,-.5,0,()=>{
    FL('rgba(200,210,255,.20)');
    BP();
    c.ellipse(0,0,d[2]*2.2,d[2]*.7,0,0,TAU);
    CF();
    FD('rgba(240,244,255,.55)',0,0,d[2]*.45);
    });
  }
  for(const t of s.stars){
    if(t.layer!==2||t.size<1.6) continue;
    const px=.15+t.layer*.22;
    const x=WP(t.x-cx*px,VW);
    const y=WP(t.y-cy*px,VH);
    GA(.5+.4*SN(tm*2+t.tw));
    SL('#cfe0ff',1);
    BP();
    MV(x-5,y);
    LT(x+5,y);
    MV(x,y-5);
    LT(x,y+5);
    CK();
  }
  GA(1);
  }

  function WD(s){
  const proj=(x,y)=>PJ(s,x,y);
  const SA=s.shake||0;
  jx=SA*SA*11*SN(s.time*47);
  jy=SA*SA*11*SN(s.time*39+1.7);
  const tm=s.time;
  const SH=s.ship;
  const sunR=SUN.radius;
  const sys=s.system;
  const SZ=s.shipScale||1;
  const SU=proj(SUN.x,SUN.y);
  const SQ=proj(SH.x,SH.y);
  SL('rgba(160,180,220,.18)',500);
  K(SU.x,SU.y,1030);
  for(const R0 of s.beltRocks||[]){
    const RP=proj(R0.x,R0.y);
    if(OFF(RP.x,RP.y,12))continue;
    RT(RP.x,RP.y,R0.rot,0,()=>{
    FR(R0.shade>.7?'rgba(205,214,238,.9)':R0.shade>.35?'rgba(140,152,178,.85)':'rgba(94,104,126,.9)',-R0.size/2,-R0.size/2,R0.size,R0.size*.72);
    });
  }
  SL('rgba(140,170,220,.13)',1);
  for(const P0 of s.planets){
    K(SU.x,SU.y,P0.orbit);
  }
  const F0=flarePhase(tm);
  const UP=1+.03*SN(tm*.8)+(F0===2?.35:F0===1?.12:0);
  const SC=F0===2?'#fff3c4':s.sunColor||GD;
  FR(G(SU.x,SU.y,sunR*.4,sunR*2.1*UP,[[0,WA(SC,.55)],[.5,WA(SC,.18)],[1,WA(SC,0)]]),SU.x-sunR*2.2,SU.y-sunR*2.2,sunR*4.4,sunR*4.4);
  const SG=c.createRadialGradient(SU.x-20,SU.y-20,10,SU.x,SU.y,sunR);
  SG.addColorStop(0,'#fff3c4');
  SG.addColorStop(.55,SC);
  SG.addColorStop(1,WA(SC,.9));
  FD(SG,SU.x,SU.y,sunR);
  pG({kind:'gas',size:sunR,tex:s.sunTex||{}},SU);
  SL(WA(SC,.5),3);
  for(let i=0;i<8;i++){
    const ang=(i/8)*TAU+tm*.15;
    const RL=sunR+14+12*SN(tm*1.3+i*2.1);
    LN(SU.x+CS(ang)*(sunR-6),SU.y+SN(ang)*(sunR-6),SU.x+CS(ang)*RL,SU.y+SN(ang)*RL);
  }
  if(F0){
    const fa=F0===2?.5:.22;
    const fb=F0===2?.18:.07;
    FR(G(SU.x,SU.y,0,1000,[[0,WA(GD,fa)],[.6,WA(GD,fb)],[1,WA(GD,0)]]),0,0,VW,VH);
  }
  const GP=proj(s.gate.x,s.gate.y);
  const GS=1+.12*SN(tm*2.4);
  GL(GP.x,GP.y,4,74,[[0,WA(AC,.3)],[.6,WA(AC,.1)],[1,WA(AC,0)]],74);
  DK(WA(AC,.9),3,[14,8],GP.x,GP.y,46*GS,-tm*40);
  SL('rgba(255,255,255,.45)',1.5);
  K(GP.x,GP.y,34*GS);
  GL(GP.x,GP.y,2,46,[[0,WA(AC,.35)],[1,WA(AC,0)]],46);
  SL('rgba(191,250,255,.85)',2);
  for(let i=0;i<3;i++){
    const ang=tm*1.2+i*TAU/3;
    A(GP.x,GP.y,24,ang,ang+1.1);
  }
  FD('#dffaff',GP.x,GP.y,6);
  const gdx=SQ.x-GP.x;
  const gdy=SQ.y-GP.y;
  const gdist=HP(gdx,gdy);
  if(gdist>14&&gdist<160){
    const gux=gdx/gdist;
    const guy=gdy/gdist;
    SL(L(GP.x+gux*8,GP.y+guy*8,SQ.x-gux*14,SQ.y-guy*14,[[0,'rgba(223,250,255,.95)'],[1,WA(AC,0)]]),4);
    LN(GP.x+gux*8,GP.y+guy*8,SQ.x-gux*14,SQ.y-guy*14);
    for(let i=0;i<3;i++){
      const f=.3+i*.22;
      FD('rgba(223, 250, 255,'+(.9-f*.7).toFixed(2)+')',GP.x+gdx*f,GP.y+gdy*f,3.5-f*1.5);
    }
  }
  TC(sys==='seruni'?'✦ GERBANG WARP → KALA':'✦ GERBANG WARP → SERUNI',GP.x,GP.y-56,f71,'#9fd8ef');
  if(sys==='seruni'){
    const ST=proj(s.station.x,s.station.y);
    RT(ST.x,ST.y,tm*.4,0,()=>{
    FR('#9fb6dd',-20,-4,40,8);
    FR(AC,-30,-9,11,18);
    FR(AC,19,-9,11,18);
    });
    FD(AC,ST.x,ST.y,5);
    TC('STASIUN SURYA',ST.x,ST.y+30,F(600,10),'#9fd8ef');
  }
  for(const P0 of s.planets){
    const PP=proj(P0.x,P0.y);
    const PZ=P0.size;
    if(OFF(PP.x,PP.y,120))continue;
    if(['Mahesa','Bima','Tara','Vayu','Laras'].includes(P0.name)){
      RT(PP.x,PP.y,-.35,0,()=>{
      SL(WA(P0.color,.55),7);
      BP();
      c.ellipse(0,0,PZ*1.75,PZ*.4,0,0,TAU);
      CK();
      });
    }
    const HO=P0.kind==='ice'||P0.kind==='ocean'?.18:.1;
    GL(PP.x,PP.y,PZ*.9,PZ*1.45,[[0,'rgba(255,255,255,0)'],[.75,WA(P0.color,HO)],[1,'rgba(255,255,255,0)']],PZ*1.45);
    const P6=c.createRadialGradient(PP.x-PZ*.35,PP.y-PZ*.35,PZ*.1,PP.x,PP.y,PZ);
    P6.addColorStop(0,P0.color);
    P6.addColorStop(1,P0.dark);
    FD(P6,PP.x,PP.y,PZ);
    pG(P0,PP);
    const S6=AT(SU.y-PP.y,SU.x-PP.x)+PI;
    const S1=CS(S6);
    const S3=SN(S6);
    const S4=L(PP.x-S1*PZ,PP.y-S3*PZ,PP.x+S1*PZ,PP.y+S3*PZ,[[0,'rgba(2,4,12,0)'],[.55,'rgba(2,4,12,0)'],[1,'rgba(2,4,12,.5)']]);
    c.save();
    BP();
    c.arc(PP.x,PP.y,PZ,0,TAU);
    c.clip();
    FR(S4,PP.x-PZ,PP.y-PZ,PZ*2,PZ*2);
    c.restore();
    if(s.scanning>=0&&s.planets[s.scanning]===P0){
      AR(AC,9,PP.x,PP.y,PZ+14,-TAU/4,-TAU/4+TAU*P0.scanProgress);
      DK(WA(AC,.9),3,[10,4],PP.x,PP.y,PZ+24);
    }
    TC((P0.discovered?'✓ ':'')+P0.name.toUpperCase(),PP.x,PP.y-PZ-8,f72,P0.discovered?GN:'#ffffff');
    if(!P0.discovered) TC(P0.resource,PP.x,PP.y+PZ+14,F('',10),MU);
  }
  for(const A0 of s.asteroids){
    const RP=proj(A0.x,A0.y);
    if(OFF(RP.x,RP.y,60))continue;
    RT(RP.x,RP.y,A0.rot,0,()=>{
    BP();
    for(let i=0;i<A0.verts.length;i++){
      const ang=(i/A0.verts.length)*TAU;
      const RR=A0.radius*A0.verts[i];
      if(i===0) MV(CS(ang)*RR,SN(ang)*RR);
      else LT(CS(ang)*RR,SN(ang)*RR);
    }
    c.closePath();
    FL(A0.hasOre?'#8a6f52':'#5d6472');
    CF();
    SL('rgba(0,0,0,.4)',2);
    CK();
    if(A0.hasOre){
      FD(GD,A0.radius*.2,-A0.radius*.15,3);
      D(-A0.radius*.3,A0.radius*.3,2.5);
    }
    });
  }
  for(const K0 of s.pickups){
    const KP=proj(K0.x,K0.y);
    const bb=SN(tm*5+K0.x)*2;
    if(K0.kind==='frag'){
      GL(KP.x,KP.y+bb,2,14,[[0,'rgba(255,233,168,.9)'],[1,'rgba(255,233,168,0)']],14);
      RT(KP.x,KP.y+bb,PI/4,0,()=>{
      FR('#ffe9a8',-6,-6,12,12);
      });
    }else if(K0.kind==='ore'){
      RT(KP.x,KP.y+bb,PI/4,0,()=>{
      FR(GD,-5,-5,10,10);
      });
    }else{
      FD(AC,KP.x,KP.y+bb,7);
      TA('center');
      T('F',KP.x,KP.y+bb+3,F(700,9),'#04060f');
    }
  }
  SL(C7,4+2*SH.craft.laser);
  c.shadowColor=AC;
  c.shadowBlur=16;
  for(const L0 of s.lasers){
    const LH=proj(L0.x,L0.y);
    const LE=proj(L0.x-L0.vx*.06,L0.y-L0.vy*.06);
    LN(LE.x,LE.y,LH.x,LH.y);
  }
  c.shadowBlur=0;
  for(const M0 of s.particles){
    const MP=proj(M0.x,M0.y);
    GA(MX(0,M0.life/M0.max));
    FD(M0.color,MP.x,MP.y,M0.size);
  }
  GA(1);
  const DC=(C,t,h,g,hd,lab,lc)=>{const P=proj(C.x,C.y),X=P.x-Math.sign(C.vx)*200,Y=P.y-(C.vy/Math.abs(C.vx))*200;SL(L(P.x,P.y,X,Y,[[0,'rgba('+t+',1)'],[1,'rgba('+t+',0)']]),7);LN(P.x,P.y,X,Y);GL(P.x,P.y,2,52,[[0,'rgba('+h+',.95)'],[.4,'rgba('+g+',.5)'],[1,'rgba('+g+',0)']],52);FD(hd,P.x,P.y,7);TC(lab,P.x,P.y-32,f71,lc);};
  if(s.comet)DC(s.comet,'255,217,122','255,240,180','255,200,90','#fff6d8','☄ KOMET EMAS','#ffd97a');
  if(s.comet2)DC(s.comet2,'223,230,242','244,247,255','210,220,240','#f4f7ff','☄ KOMET PERAK','#dfe6f2');
  if(s.anomaly){
    const A9=s.anomaly;
    const AP=proj(A9.x,A9.y);
    const AU=1+.15*SN(tm*3);
    const ID=A9.kind==='debris';
    const A1=ID?'255, 200, 87':'192, 132, 252';
    const A2=ID?'255, 220, 130':'216, 180, 254';
    DK('rgba('+A1+', 0.85)',ID?3:2,[8,6],AP.x,AP.y,30*AU);
    SS('rgba('+A1+', 0.35)');
    K(AP.x,AP.y,44*AU);
    GL(AP.x,AP.y,2,30,[[0,'rgba('+A2+', 0.7)'],[1,'rgba('+A1+', 0)']],30);
    TC(A9.kind==='signal'?'?':A9.kind==='debris'?'◆':'≋',AP.x,AP.y+6,F(700,16),ID?GD:'#e9d5ff');
    TC('◈ '+A9.name.toUpperCase(),AP.x,AP.y-40,f71,ID?GD:'#d8b4fe');
    if(ID&&A9.reward)TC('+'+A9.reward+' BIJIH',AP.x,AP.y+62,f81,GD);
    if(A9.kind==='signal'&&A9.progress>0){
      AR(AC,4,AP.x,AP.y,36,-TAU/4,-TAU/4+TAU*A9.progress);
    }
  }
  if(sys==='kala'&&s.storm){
    const T0=s.storm;
    const TP=proj(T0.x,T0.y);
    DK(WA(RD,.9),3,[10,8],TP.x,TP.y,T0.radius,-tm*30);
    SS('rgba(255,107,107,.3)');
    K(TP.x,TP.y,T0.radius+12);
    for(const R0 of T0.rocks){
      const RA=R0.a+tm*R0.w;
      RT(TP.x+CS(RA)*R0.r,TP.y+SN(RA)*R0.r,R0.rot+tm*R0.spin,0,()=>{
      BP();
      for(let i=0;i<7;i++){
        const an=i/7*TAU;
        const r=R0.size*R0.verts[i];
        if(i)LT(CS(an)*r,SN(an)*r);
        else MV(CS(an)*r,SN(an)*r);
      }
      c.closePath();
      FL('#6a707c');
      CF();
      SL('rgba(0,0,0,.4)',2);
      CK();
      });
    }
    for(const O0 of T0.ores){
      if(O0.taken)continue;
      const OX=TP.x+CS(O0.a)*O0.r;
      const OY=TP.y+SN(O0.a)*O0.r;
      const OG=20+3*SN(tm*3);
      GL(OX,OY,2,OG,[[0,'rgba(255,200,87,.8)'],[1,'rgba(255,200,87,0)']],OG);
      RT(OX,OY,PI/4,0,()=>{
      FR(GD,-6,-6,12,12);
      SL('#8a6a2f',1.5);
      c.strokeRect(-6,-6,12,12);
      });
      TC('+10',OX,OY+24,f81,GD);
    }
    TC('⚠ BADAI ASTEROID · +30 BIJIH',TP.x,TP.y-T0.radius-14,f71,RD);
  }
  if(sys==='kala'&&s.vortex){
    const V0=s.vortex;
    const VP=proj(V0.x,V0.y);
    const VR=V0.radius;
    const VS=1+.1*SN(tm*2.2);
    GL(VP.x,VP.y,4,VR*1.5,[[0,WA(C7,.4)],[.6,WA(C7,.12)],[1,WA(C7,0)]],VR*1.5);
    SS(WA(C7,.85));
    for(let arm=0;arm<3;arm++){
      c.lineWidth=5-arm;
      A(VP.x,VP.y,VR*(.3+arm*.28)*VS,tm*(.9+arm*.2)+arm*2.1,tm*(.9+arm*.2)+arm*2.1+4.2);
    }
    DK(V0.armed?WA(C7,.9):WA(C7,.35),2,[10,6],VP.x,VP.y,VR+30,-tm*50);
    FD('#bffaff',VP.x,VP.y,6);
    TC('✦ PUSARAN GRAVITASI',VP.x,VP.y-VR-42,f71,'#9fe8f5');
    if(V0.sling){
      SL('#bffaff',3);
      A(VP.x,VP.y,VR+42,PI/2,PI);
      SL('rgba(191,250,255,.55)',2);
      A(VP.x,VP.y,VR+58,PI*.62,PI*.9);
      const AX=VP.x;
      const AY=VP.y+VR+42;
      const AA=PI/4;
      FL('#bffaff');
      DM([[AX+CS(AA)*14,AY+SN(AA)*14],[AX+CS(AA+2.6)*10,AY+SN(AA+2.6)*10],[AX+CS(AA-2.6)*10,AY+SN(AA-2.6)*10]]);
      TC('+12 DATA',VP.x-(VR+85)*.7071,VP.y+(VR+85)*.7071,f81,'#bffaff');
      SL('rgba(255,209,102,.6)',2);
      BP();
      for(let j=0;j<=20;j++){
        const ang=.6+j*.225;
        const RR=VR*(.92-j*.035);
        const px=VP.x+CS(ang)*RR;
        const py=VP.y+SN(ang)*RR;
        if(j)LT(px,py);
        else MV(px,py);
      }
      CK();
      for(let i=0;i<6;i++){
        FD('rgba(255,209,102,'+(55+i*8)/100+')',VP.x+CS(.6+i*.9)*VR*(.92-i*.14),VP.y+SN(.6+i*.9)*VR*(.92-i*.14),3.5+i*.5);
      }
      SL('rgba(255,209,102,.85)',2);
      for(const j of[2,10,18]){
        const ang=.6+j*.225;
        const RR=VR*(.92-j*.035);
        const px=VP.x+CS(ang)*RR;
        const py=VP.y+SN(ang)*RR;
        const HL=VR*.1556;
        const HA=AT(CS(ang)*RR-SN(ang)*HL,-SN(ang)*RR-CS(ang)*HL);
        BP();
        MV(px+CS(HA+2.5)*8,py+SN(HA+2.5)*8);
        LT(px,py);
        LT(px+CS(HA-2.5)*8,py+SN(HA-2.5)*8);
        CK();
      }
    }
  }
  if(sys==='kala'&&s.oldStation){
    const OS=s.oldStation;
    const ST=proj(OS.x,OS.y);
    if(ST.x>-160&&ST.x<VW+160&&ST.y>-160&&ST.y<VH+160){
      const BL=.5+.5*SN(tm*3);
      if(OS.salvaged)GA(.45);
      RT(ST.x,ST.y,-.12,0,()=>{
      FR('#7a5c38',-52,-5,104,10);
      FR('#3a4a5a',-52,-24,34,9);
      FR('#8a6a42',-16,-14,32,28);
      RT(35,16,.5,0,()=>{
      FR('#2c3844',-17,-4,34,9);
      });
      SL('rgba(0,0,0,.5)',1.5);
      c.strokeRect(-16,-14,32,28);
      GL(12,-14,1,12,[[0,'rgba(255,179,71,'+(.25+.5*BL).toFixed(2)+')'],[1,'rgba(255,179,71,0)']],12);
      FD(FM,12,-14,3);
      });
      FD('rgba(120,120,130,.8)',ST.x+58,ST.y+26,2);
      D(ST.x+62,ST.y+18,1.5);
      GA(1);
      TC('✦ STASIUN TUA',ST.x,ST.y-44,f71,FM);
      TC(OS.salvaged?'SUDAH DIBONGKAR':'BONGKAR +18 BIJIH',ST.x,ST.y+40,F('',10),MU);
      if(OS.salvaged)T('+18 BIJIH · +10 DATA',ST.x+78,ST.y,f71,GD);
      if(OS.progress>0){
        AR(FM,4,ST.x,ST.y,64,-TAU/4,-TAU/4+TAU*OS.progress);
      }
    }
  }
  // Ghost wreck: lives in Seruni; a staged Kala frame may borrow it.
  if(s.ghost&&(sys==='seruni'||s.ghost.staged)){
    const G0=s.ghost;
    const GH=proj(G0.x,G0.y);
    if(GH.x>-160&&GH.x<VW+160&&GH.y>-160&&GH.y<VH+160){
      const BL=.5+.5*SN(tm*1.8);
      if(G0.looted)GA(.45);
      RT(GH.x,GH.y,-.12,0,()=>{
      FR('#2c3844',-46,-6,84,12);
      FR('#1e2833',-46,-6,20,12);
      FR('#3d4c5e',38,-4,14,8);
      SL('rgba(0,0,0,.5)',1.5);
      c.strokeRect(-46,-6,84,12);
      SL('#4a5a6a',3);
      LN(-8,-6,-20,-34);
      FR('rgba(125,249,255,.25)',-30,-30,16,10);
      if(!G0.looted){
        GL(30,-10,1,12,[[0,'rgba(125,249,255,'+(.25+.6*BL).toFixed(2)+')'],[1,'rgba(125,249,255,0)']],12);
        GA(.2+.8*BL);
        FD('#9fe8f5',30,-10,3);
      }
      });
      GA(1);
      TC('✦ KAPAL HANTU',GH.x,GH.y-44,f71,'#9fe8f5');
      TC(G0.looted?'SUDAH DIJARAH':'JARAH +25 BIJIH',GH.x,GH.y+40,F('',10),G0.looted?MU:GD);
      if(G0.looted)T('+25 BIJIH',GH.x+78,GH.y,f71,GD);
      if(G0.progress>0){
        AR(C7,4,GH.x,GH.y,64,-TAU/4,-TAU/4+TAU*G0.progress);
      }
    }
  }
  // Cargo hauler: same Seruni home, same staged-frame rule.
  if(s.cargo&&(sys==='seruni'||s.cargo.staged)){
    const C0=s.cargo;
    const CG=proj(C0.x,C0.y);
    if(CG.x>-160&&CG.x<VW+160&&CG.y>-160&&CG.y<VH+160){
      const BL=.5+.5*SN(tm*2.4);
      if(C0.looted)GA(.45);
      RT(CG.x,CG.y,-.12,0,()=>{
      FR('#6e4a2f',-52,-8,104,16);
      FR('#5a3a24',-52,-8,20,16);
      FR('#a06a35',-40,-26,28,18);
      FR('#8a5a2e',-8,-26,28,18);
      FR('#b57a3a',24,-26,24,18);
      SL('rgba(0,0,0,.5)',1.5);
      c.strokeRect(-52,-8,104,16);
      SL('#8a6a42',3);
      LN(30,-8,44,-34);
      if(!C0.looted){
        GL(44,-34,1,12,[[0,'rgba(255,209,102,'+(.25+.6*BL).toFixed(2)+')'],[1,'rgba(255,209,102,0)']],12);
        GA(.2+.8*BL);
        FD(C9,44,-34,3);
      }
      });
      GA(1);
      TC('✦ KAPAL KARGO',CG.x,CG.y-44,f71,GN);
      TC(C0.looted?'SUDAH DIJARAH':'JARAH +40 BIJIH',CG.x,CG.y+40,F('',10),C0.looted?MU:GD);
      if(C0.looted)T('+40 BIJIH',CG.x+78,CG.y,f71,GD);
      if(C0.progress>0){
        AR(GN,4,CG.x,CG.y,64,-TAU/4,-TAU/4+TAU*C0.progress);
      }
    }
  }
  // Relay tower: same Seruni home, same staged-frame rule.
  if(s.relay&&(sys==='seruni'||s.relay.staged)){
    const R0=s.relay;
    const RY=proj(R0.x,R0.y);
    if(RY.x>-160&&RY.x<VW+160&&RY.y>-160&&RY.y<VH+160){
      const BL=.5+.5*SN(tm*2.0);
      if(R0.looted)GA(.45);
      RT(RY.x,RY.y,-.08,0,()=>{
      FR('#2c3140',-14,0,28,8);
      FR('#3a3f52',-4,-52,8,52);
      FR('#4a5068',-20,-40,40,4);
      FR('#4a5068',-14,-26,28,4);
      SL('rgba(0,0,0,.5)',1.5);
      c.strokeRect(-4,-52,8,52);
      FD('#7d8aa8',-16,-56,9);
      SL('#5a6480',2);
      LN(-8,-52,-16,-56);
      if(!R0.looted){
        GL(0,-56,1,12,[[0,'rgba(183,140,255,'+(.25+.6*BL).toFixed(2)+')'],[1,'rgba(183,140,255,0)']],12);
        GA(.2+.8*BL);
        FD('#d6b8ff',0,-56,3);
      }
      });
      GA(1);
      TC('✦ MENARA RELAI',RY.x,RY.y-78,f71,'#c9a7ff');
      TC(R0.looted?'SUDAH DIJARAH':'JARAH +30 BIJIH',RY.x,RY.y+40,F('',10),R0.looted?MU:GD);
      if(R0.looted)T('+30 BIJIH',RY.x+78,RY.y,f71,GD);
      if(R0.progress>0){
        AR('#b78cff',4,RY.x,RY.y,64,-TAU/4,-TAU/4+TAU*R0.progress);
      }
    }
  }
  // Minefield: red mines in Kala — one laser hit pops one (+2 ore).
  if(sys==='kala'&&s.mines&&s.mines.length){
    let cx=0,cy=0;
    for(const M0 of s.mines){cx+=M0.x;cy+=M0.y;}
    cx/=s.mines.length;cy/=s.mines.length;
    const CP=proj(cx,cy);
    TC('⚠ MEDAN RANJAU',CP.x,CP.y-44,f71,RD);
    TC('TEMBAK +2 BIJIH',CP.x,CP.y+52,F('',10),GD);
    for(const M0 of s.mines){
      const MP=proj(M0.x,M0.y);
      if(MP.x>-60&&MP.x<VW+60&&MP.y>-60&&MP.y<VH+60){
        const BL=.5+.5*SN(tm*2.6);
        DK(RD,2,[6,4],MP.x,MP.y,12);
        FD('#3a0d0d',MP.x,MP.y,9);
        SL('#ff6b6b',2);
        for(let k=0;k<8;k++){const a=k/8*TAU;LN(MP.x+CS(a)*9,MP.y+SN(a)*9,MP.x+CS(a)*14,MP.y+SN(a)*14);}
        GL(MP.x,MP.y,1,10,[[0,'rgba(255,107,107,'+(.3+.6*BL).toFixed(2)+')'],[1,'rgba(255,107,107,0)']],10);
        FD('#ff8a8a',MP.x,MP.y,3);
      }
    }
  }
  function DR(DP,D0,label,sc){
    RT(DP.x,DP.y,AT(SH.y-D0.y,SH.x-D0.x),sc||1,()=>{
    FL(RD);
    DM([[15,0],[-11,-10],[-6,0],[-11,10]]);
    });
    for(let h=0;h<3;h++){
      FD(h<D0.hp?RD:'rgba(255,255,255,.18)',DP.x-8+h*8,DP.y+18,2);
    }
    TC(label,DP.x,DP.y+30,F(700,9),'#ff9a9a');
  }
  if(sys==='seruni'){
    for(const D0 of s.drones){
      const DP=proj(D0.x,D0.y);
      if(OFF(DP.x,DP.y,60))continue;
      if(D0.aggro){
        SL('rgba(255,107,107,.85)',2);
        K(DP.x,DP.y,26+3*SN(tm*6));
        TC('!',DP.x,DP.y-22,F(800,14),RD);
      }
      DR(DP,D0,'BAJAK LAUT');
    }
  }
  if(sys==='kala'&&s.bossDrones){
    for(const D0 of s.bossDrones){
      const DP=proj(D0.x,D0.y);
      if(OFF(DP.x,DP.y,60))continue;
      DR(DP,D0,'PENGAWAL',1.4);
    }
  }
  if(s.wreck){
    const WR=proj(s.wreck.x,s.wreck.y);
    RT(WR.x,WR.y,.6,1.4,()=>{
    FL('rgba(255,107,107,.38)');
    DM([[15,0],[-11,-10],[-6,0],[-11,10]]);
    SL('rgba(20,8,8,.75)',1.5);
    BP();
    MV(-7,-7);
    LT(1,0);
    LT(-4,8);
    CK();
    });
    FD('rgba(120,120,130,.8)',WR.x-18,WR.y+12,2);
    D(WR.x+16,WR.y-10,2);
    D(WR.x+20,WR.y+9,1.5);
  }
  if(s.boss){
    const B0=s.boss;
    const BO=proj(B0.x,B0.y);
    const RS=BOSS.renderScale;
    const BR=BOSS.radius*RS;
    const ER=B0.phase>=2;
    if(B0.mode==='telegraph'){
      const AM=proj(B0.aimX,B0.aimY);
      SL(WA(RD,.8),2);
      SD([10,6]);
      LO(-tm*80);
      LN(BO.x,BO.y,AM.x,AM.y);
      SD([]);
      SS(WA(RD,.6));
      K(AM.x,AM.y,18+4*SN(tm*8));
    }
    RT(BO.x,BO.y,tm*.6,0,()=>{
    DK(ER?WA(RD,.8):WA(C9,.7),2,[12,8],0,0,BR+14*RS);
    });
    RT(BO.x,BO.y,AT(SH.y-B0.y,SH.x-B0.x),0,()=>{
    FL(L(-BR,0,BR,0,[[0,ER?'#7a1f16':'#8a6a1a'],[.5,ER?'#ff5a4e':C9],[1,ER?'#7a1f16':'#8a6a1a']]));
    DM([[BR,0],[0,-BR*.75],[-BR*.8,0],[0,BR*.75]]);
    SL('rgba(255,240,180,.8)',1.5);
    CK();
    if(ER){
      SL('rgba(60,8,4,.85)',2);
      BP();
      MV(-BR*.6,-BR*.2);
      LT(-BR*.1,BR*.2);
      LT(BR*.3,-BR*.3);
      LT(BR*.6,BR*.1);
      CK();
    }
    });
    const C2=B0.vulnerable?.95:.45;
    GL(BO.x,BO.y,1,16*RS,[[0,'rgba(255, 240, 200, '+C2+')'],[.5,WA(C9,C2*.6)],[1,WA(C9,0)]],16*RS);
    FD(B0.vulnerable?'#fff6d8':C9,BO.x,BO.y,B0.vulnerable?7*RS:5*RS);
    const bw=72;
    const bx=BO.x-bw/2;
    const by=BO.y-BR-26;
    RB(c,'rgba(255,255,255,.15)',bx,by,bw,7,3.5);
    for(let h=0;h<BOSS.hp;h++){
      FR(h<B0.hp?C9:'rgba(255,255,255,.12)',bx+2+h*((bw-4)/BOSS.hp),by+1.5,(bw-4)/BOSS.hp-2,4);
    }
    TC('👑 PENJAGA RELIK · FASE '+B0.phase,BO.x,by-6,f81,ER?'#ff8a80':C9);
  }
  for(const S9 of s.bossShots||[]){
    const SO=proj(S9.x,S9.y);
    if(S9.drone){
      const vel=HP(S9.vx,S9.vy)||1;
      const ux=S9.vx/vel;
      const uy=S9.vy/vel;
      SL('rgba(255,107,107,.9)',3);
      LN(SO.x-ux*90,SO.y-uy*90,SO.x,SO.y);
      RT(SO.x,SO.y,AT(uy,ux),0,()=>{
      FL('#ffd7d7');
      DM([[12,0],[-8,-4.5],[-12,0],[-8,4.5]]);
      });
      continue;
    }
    GL(SO.x,SO.y,1,12,[[0,'rgba(255,220,220,.95)'],[.4,WA(RD,.6)],[1,WA(RD,0)]],12);
    FD(RD,SO.x,SO.y,4.5);
  }
  if(s.scanning>=0){
    const P0=s.planets[s.scanning];
    const PP=proj(P0.x,P0.y);
    c.save();
    SL(AC,10);
    c.shadowColor=AC;
    c.shadowBlur=36;
    SD([18,4]);
    LO(-tm*60);
    LN(SQ.x,SQ.y,PP.x,PP.y);
    c.restore();
  }
  if(s.waypoint){
    const WY=proj(s.waypoint.x,s.waypoint.y);
    SL(AC,1.5);
    SD([5,4]);
    K(WY.x,WY.y,12+2*SN(tm*4));
    SD([]);
    WX(WY.x,WY.y);
  }
  for(const TL of s.trail||[]){
    const TR=proj(TL.x,TL.y);
    GA(MX(0,TL.life/TL.max)*.75);
    FD(FM,TR.x,TR.y,(1+3.5*(TL.life/TL.max))*(1+.5*SH.craft.engine));
  }
  GA(1);
  const V9=HP(SH.vx,SH.vy);
  if(V9>240){
    const ux=SH.vx/V9;
    const uy=SH.vy/V9;
    SL('rgba(180,210,255,.22)',1.5);
    for(let i=0;i<4;i++){
      const LX=(i*97+tm*300)%260-40;
      const LY=(i*61)%90-45;
      const X0=SQ.x-ux*LX-uy*LY;
      const Y0=SQ.y-uy*LX+ux*LY;
      LN(X0,Y0,X0-ux*34,Y0-uy*34);
    }
  }
  RT(SQ.x,SQ.y,SH.angle,SZ,()=>{
  if(SH.invulnerable>0&&MF(tm*12)%2===0){
    GA(.35);
  }
  if(SH.thrusting){
    GL(-14,0,1,26,[[0,'rgba(255,179,71,.5)'],[1,'rgba(255,179,71,0)']],26);
    const F2=12+6*SN(tm*30);
    FL(L(-14,0,-14-F2,0,[[0,'#ffe08a'],[1,'rgba(255,120,40,0)']]));
    DM([[-13,-5],[-14-F2,0],[-13,5]]);
  }
  FL('#dfe8fa');
  DM([[22,0],[-12,-13],[-7,0],[-12,13]]);
  FD(AC,5,0,5);
  SL(WA(AC,.7),1.5);
  BP();
  MV(-12,-13);
  LT(-17,-8);
  MV(-12,13);
  LT(-17,8);
  CK();
  });
  GA(1);
  if(SH.relicShield){
    const S5=1+.12*SN(tm*3);
    SL(GD,3);
    SD([8,6]);
    K(SQ.x,SQ.y,30*SZ*S5);
    SD([]);
    GL(SQ.x,SQ.y,2,30*SZ,[[0,'rgba(255,220,130,.7)'],[1,'rgba(255,200,87,0)']],30*SZ);
    const LB=SQ.y-30*SZ-(s.won?40:24);
    FR('rgba(4,8,20,.7)',SQ.x-46,LB,92,15);
    TC('PERISAI RELIK',SQ.x,LB+12,f71,GD);
  }
  }

  function AW(s){
  if(s.targetPlanet<0) return;
  const P0=s.planets[s.targetPlanet];
  if(P0.discovered) return;
  const SP=PJ(s,P0.x,P0.y);
  if(SP.x>0&&SP.x<SX&&SP.y>TH&&SP.y<VH-22) return;
  const HX=490;
  const HY=240;
  const A9=AT(SP.y-HY,SP.x-HX);
  const AX=MX(24,MN(SX-24,HX+CS(A9)*430));
  const AY=MX(TH+24,MN(VH-46,HY+SN(A9)*190));
  const DT=MX(0,MR(HP(s.ship.x-P0.x,s.ship.y-P0.y)-P0.size));
  RT(AX,AY,A9,0,()=>{
  FL(AC);
  DM([[12,0],[-8,-8],[-4,0],[-8,8]]);
  });
  TC(P0.name.toUpperCase()+' · '+DT,AX,AY+22,f71,AC);
  }

  function HD(s){
  FR('rgba(4,8,20,.82)',0,0,VW,TH);
  FR(PE,0,TH,VW,1);
  const SH=s.ship;
  TA('left');
  TB('middle');
  T('ASTRA CARTOGRAPHER',12,TH/2+1,F(800,15),AC);
  T('SISTEM '+(s.systemName||'SERUNI'),12,TH-8,F('',10),MU);
  let x=210;
  function cap(t,w){
    T(t,x,11,F(700,10),MU);
    x+=w;
  }
  function val(t){
    T(t,x,26,f74);
  }
  cap('BAHAN BAKAR',118);
  MT(c,x,15,84,9,SH.fuel/SH.fuelMax,SH.fuel<=25?RD:AC);
  T(''+MC(SH.fuel),x+90,20,f72,SH.fuel<=25?RD:TX);
  x+=128;
  cap('LAMBUNG',92);
  MT(c,x,15,70,9,SH.hull/SH.hullMax,SH.hull<=30?RD:GN);
  T(''+MX(0,MC(SH.hull)),x+76,20,f72);
  x+=108;
  cap('BIJIH',64);
  val('⛏ '+SH.ore);
  x+=64;
  if(!s.dataCollapsed){
    cap('DATA',56);
    val('◈ '+SH.data);
    x+=56;
  }
  const F9=FC(s);
  cap('PETA',52);
  val(F9+'/10');
  x+=56;
  T(s.speedrun?'SPEEDRUN':'WAKTU',x,11,F(700,10),MU);
  T(CL(s.time),x,26,F(700,13));
  x+=62;
  T('SKOR',x,11,F(700,10),MU);
  const S0=s.over||s.won?s.score:MF(SH.data*10+SH.ore*5);
  T(''+S0,x,26,f74,GD);
  T('M'+SH.craft.engine+'·L'+SH.craft.laser+'·H'+SH.craft.hull,x+40,26,f71,GD);
  const O9=['tank','shield','laser','scanner'].filter((id)=>SH.upgrades[id]).length;
  x+=98;
  T('UPG',x,11,F(700,10),MU);
  for(let i=0;i<4;i++){
    FD(i<O9?GD:'rgba(255,255,255,.18)',x+8+i*13,24,4.5);
  }
  const DL={easy:'MUDAH',normal:'NORMAL',hard:'SULIT'}[s.difficulty]||'NORMAL';
  T(DL,x+62,20,F(800,10),s.difficulty==='hard'?RD:s.difficulty==='easy'?GN:MU);
  }

  function FW(t,x,y,W0,lh,M0){
  M0=M0||99;
  const w0=t.split(' ');
  let l0='';
  let r0=y;
  let l1=1;
  for(const w of w0){
    const t1=l0?l0+' '+w:w;
    if(MW(t1)>W0&&l0){
      c.fillText(l0,x,r0);
      l0=w;
      r0+=lh;
      l1+=1;
      if(l1>=M0){
        let t2=l0;
        while(t2.length>1&&MW(t2+'…')>W0) t2=t2.slice(0,-1);
        c.fillText(t2+'…',x,r0);
        return l1;
      }
    }else l0=t1;
  }
  c.fillText(l0,x,r0);
  return l1;
  }

  function PS(s,ui){
  ui=ui||{};
  const PL=s.planets;
  FR(PN,SX,TH+1,VW-SX,VH-TH-1);
  FR(PE,SX,TH+1,1,VH-TH-1);
  const px=SX+12;
  const pw=VW-SX-24;
  TA('left');
  TB('alphabetic');
  T(ui.daily?'✦ TANTANGAN HARIAN':'✦ MISI',px,TH+20,f81,GD);
  const F9=FC(s);
  const g=s.won
    ?'Peta bintang lengkap!'
    :ui.daily
      ?'Tantangan harian — '+F9+'/'+ui.daily.planets+' dunia · '+s.ship.ore+'/'+ui.daily.ore+' bijih.'
      :F9===0
        ?'Terbang ke planet, tekan E untuk memindai.'
        :'Petakan '+(10-F9)+' dunia lagi untuk melengkapi peta.';
  FS(F('',12),TX);
  FW(g,px,TH+38,pw,15);
  let r=TH+62;
  if(s.craftOpen&&!s.won&&!s.over){
    r+=8;
    FR('rgba(255,200,87,.16)',px,r,pw,100);
    T('⚙ BENGKEL SALVAGE — tekan 5/6/7',px+8,r+16,f81,GD);
    let TY=r+34;
    for(const T0 of CRAFT_TRACKS){
      const lvl=s.ship.craft[T0.id]||0;
      const c0=lvl>=3?null:T0.costs[lvl];
      const a0=c0!==null&&s.ship.ore>=c0;
      T('['+T0.key+'] '+T0.name+' '+'●'.repeat(lvl)+'○'.repeat(3-lvl)+' — '+(c0===null?'MAKS ✓':c0+' bijih'),px+8,TY,f01,c0===null?GN:a0?TX:MU);
      TY+=15;
    }
    T('Bijih: '+s.ship.ore+' · U untuk menutup',px+8,TY+2,f01,MU);
    r+=110;
  }
  if(s.targetPlanet>=0&&!PL[s.targetPlanet].discovered){
    const P0=PL[s.targetPlanet];
    const DT=MX(0,MR(HP(s.ship.x-P0.x,s.ship.y-P0.y)-P0.size));
    T('◎ TARGET',px,r,f81,AC);
    r+=16;
    T(P0.name+' — '+P0.resource,px,r,F(700,13));
    r+=16;
    T('Jarak '+DT+' · dalam jangkauan: '+(DT<SHIP.scanRange?'YA — tekan E':'mendekat…'),px,r,f01,MU);
    r+=8;
  }
  if(s.scanning>=0){
    r+=14;
    T('MEMINDAI…',px,r,f71,AC);
    r+=8;
    MT(c,px,r,pw,8,PL[s.scanning].scanProgress,AC);
    r+=14;
  }
  if(s.anomaly&&!s.won&&!s.over){
    const A9=s.anomaly;
    const AD=MX(0,MR(HP(s.ship.x-A9.x,s.ship.y-A9.y)));
    r+=12;
    T('◈ ANOMALI',px,r,f81,'#c084fc');
    r+=16;
    T(A9.name+' — jarak '+AD,px,r,f72);
    r+=15;
    FS(f01,MU);
    const HL=FW(A9.hint,px,r,pw,13,2);
    r+=HL*13;
    if(A9.kind==='signal'&&A9.progress>0){
      r+=4;
      MT(c,px,r,pw,8,A9.progress,'#c084fc');
      r+=8;
    }
    r+=4;
  }
  if(s.chainActive&&s.anomaly&&s.anomaly.chain){
    r+=12;
    T('⛓ RANTAI '+(s.anomaly.chainStep+1)+'/3',px,r,f81,'#ffd97a');
    r+=15;
    FS(f01,TX);
    const C1=FW('Langkah '+(s.anomaly.chainStep+1)+' dari 3 — selesaikan untuk bonus akhir.',px,r,pw,13,2);
    r+=C1*13;
    r+=4;
  }
  if(s.system==='seruni'&&PL.every((planet)=>planet.discovered)&&!s.won){
    r+=12;
    T('✦ GERBANG WARP',px,r,f81,AC);
    r+=15;
    FS(f01,TX);
    const G1=FW('Seruni lengkap! Terbang ke gerbang di timur laut untuk ke Sistem Kala.',px,r,pw,13,2);
    r+=G1*13;
    r+=4;
  }
  if(s.docked&&!s.won&&!s.over){
    r+=12;
    T('⚙ BENGKEL STASIUN — tekan 1-4',px,r,f81,GD);
    r+=6;
    FR(PE,px,r,pw,1);
    r+=15;
    for(const U0 of UPGRADES){
      const O9=s.ship.upgrades[U0.id];
      const a0=s.ship.ore>=U0.cost;
      T('['+U0.key+'] '+U0.name+' — '+(O9?'✓ TERPASANG':U0.cost+' bijih'),px,r,f01,O9?GN:a0?TX:MU);
      r+=15;
    }
    r+=2;
  }
  if(!s.logCollapsed){
    r+=12;
    T('▤ LOG PENEMUAN',px,r,f81,GD);
    r+=6;
    FR(PE,px,r,pw,1);
    r+=16;
    const E0=s.log.slice(-6);
    for(const E1 of E0){
      T(CL(E1.t),px,r,f01,MU);
      FL(LG);
      const L0=FW(E1.text,px+34,r,pw-34,13,2);
      r+=4+L0*13;
      if(r>VH-178) break;
    }
  }
  if(!s.mapCollapsed){
    const MY=VH-158;
    T('⌖ PETA SISTEM',px,MY,f81,GD);
    const W1=pw;
    const H1=118;
    const X1=px;
    const T1=MY+8;
    RB(c,'rgba(255,255,255,.05)',X1,T1,W1,H1,6);
    SS(PE);
    CK();
    const X2=W1/WORLD.width;
    const Y2=H1/WORLD.height;
    FD(GD,X1+SUN.x*X2,T1+SUN.y*Y2,4);
    for(const P0 of PL){
      FD(P0.discovered?GN:'#8b93a3',X1+P0.x*X2,T1+P0.y*Y2,P0.discovered?4:3);
    }
    if(s.system==='seruni'){
      FR(AC,X1+s.station.x*X2-2,T1+s.station.y*Y2-2,4,4);
    }
    SS(AC);
    K(X1+s.gate.x*X2,T1+s.gate.y*Y2,4);
    if(s.system==='kala'&&s.vortex){
      FD(C7,X1+s.vortex.x*X2,T1+s.vortex.y*Y2,3);
    }
    if(s.system==='kala'&&s.oldStation){
      FR(s.oldStation.salvaged?'rgba(255,179,71,.35)':FM,X1+s.oldStation.x*X2-2,T1+s.oldStation.y*Y2-2,4,4);
    }
    if(s.system==='seruni'&&s.ghost){
      FR(s.ghost.looted?'rgba(125,249,255,.35)':C7,X1+s.ghost.x*X2-2,T1+s.ghost.y*Y2-2,4,4);
    }
    if(s.system==='seruni'&&s.cargo){
      FR(s.cargo.looted?'rgba(111,227,165,.35)':GN,X1+s.cargo.x*X2-2,T1+s.cargo.y*Y2-2,4,4);
    }
    if(s.system==='seruni'&&s.relay){
      FR(s.relay.looted?'rgba(183,140,255,.35)':'#b78cff',X1+s.relay.x*X2-2,T1+s.relay.y*Y2-2,4,4);
    }
    if(s.anomaly){
      RT(X1+s.anomaly.x*X2,T1+s.anomaly.y*Y2,PI/4,0,()=>{
      FR('#c084fc',-3,-3,6,6);
      });
    }
    FD('#ffffff',X1+s.ship.x*X2,T1+s.ship.y*Y2,3.5);
    SS('rgba(255,255,255,.8)');
    K(X1+s.ship.x*X2,T1+s.ship.y*Y2,6);
    SS(WA(AC,.5));
    c.strokeRect(X1+s.camera.x*X2,T1+s.camera.y*Y2,SX*X2,VH*Y2);
  }
  }

  function KY(s){
  if(!s.hintCollapsed){
    FR('rgba(4,8,20,.66)',0,VH-22,SX,22);
    TA('left');
    TB('middle');
    T('WASD / Panah — terbang   ·   Klik — autopilot ke titik   ·   E — pindai planet   ·   Spasi / tahan klik — laser tambang   ·   1–4 — bengkel stasiun   ·   U — Bengkel Salvage   ·   P — jeda   ·   M — suara',12,VH-11,f01,MU);
    TB('alphabetic');
  }
  if(s.ship.fuel<=25&&!s.over&&!s.won){
    TC('⚠ BAHAN BAKAR MENIPIS — MERAPAT KE STASIUN SURYA',490,TH+22,f72,RD);
  }
  const F0=flarePhase(s.time);
  if(F0)TC(F0===2?'⚠ SUAR SURYA — BERLINDUNG DI BALIK PLANET!':'⚠ SUAR SURYA SEBENTAR LAGI — CARI PLANET!',250,TH+44,f72,F0===2?GD:OR);
  }

  function GU(){
  FR('rgba(3,5,14,.78)',0,0,VW,VH);
  const W9=680;
  const H9=340;
  const X9=(VW-W9)/2;
  const Y9=64;
  RB(c,PN,X9,Y9,W9,H9,12);
  SL(GD,2);
  CK();
  TA('center');
  T('✦ PANDUAN AWAL — SS LONTARA',VW/2,Y9+40,F(800,22),GD);
  const L0=[
  'Tujuan: petakan kesepuluh dunia Seruni dan Kala sebelum bahan bakar habis.',
  'WASD / Panah — terbang  ·  Klik — autopilot ke titik / target planet',
  'E — pindai planet (tahan diam, kecepatan rendah)  ·  Spasi — laser tambang',
  'Merapat ke Stasiun Surya untuk isi bahan bakar dan beli upgrade (tombol 1–4).',
  'Tangkap Komet Emas (+data, +bijih) dan selesaikan anomali untuk bonus.',
  'Gerbang Warp di timur laut membuka Sistem Kala — tiga dunia baru.',
  'Drone bajak laut menjaga Bima dan Mahesa — 3 tembakan laser menghancurkannya.',
  'Kemajuan tersimpan otomatis; tekan C di layar judul untuk melanjutkan.',
  'P — jeda  ·  M — suara (termasuk musik latar).',
  ];
  let r=Y9+74;
  for(const l of L0){
    T(l,VW/2,r,F('',14));
    r+=26;
  }
  T('— TEKAN SPASI / KLIK UNTUK MULAI —',VW/2,Y9+H9-28,F(800,16),AC);
  TA('left');
  }

  function VL(t,L0,a){
  FR('rgba(3,5,14,.3)',0,0,VW,VH);
  TA('center');
  T(t,VW/2,168,F(800,44),a);
  let r=206;
  for(const l of L0){
    T(l,VW/2,r,F('',15));
    r+=24;
  }
  }

  function CX(s){
  FR('rgba(3,5,14,.82)',0,0,VW,VH);
  const W9=900;
  const H9=440;
  const X9=(VW-W9)/2;
  const Y9=20;
  RB(c,PN,X9,Y9,W9,H9,12);
  SL(GD,2);
  CK();
  TA('center');
  T('📖 CODEX — CATATAN PENJELAJAH',VW/2,Y9+36,F(800,22),GD);
  const U9=CODEX.filter((N0)=>s.codex&&s.codex[N0.id]).length;
  T(U9+'/'+CODEX.length+' entri ditemukan — petakan dunia, tangkap komet, dan kalahkan Penjaga Relik untuk melengkapinya.',VW/2,Y9+58,F('',12),MU);
  TA('left');
  const CW=(W9-72)/2;
  const C1=X9+24;
  const C2=X9+24+CW+24;
  CODEX.forEach((N0,i)=>{
    const I0=i<7?0:1;
    const I1=i<7?i:i-7;
    const X0=I0===0?C1:C2;
    const Y0=Y9+82+I1*46;
    const F9=s.codex&&s.codex[N0.id];
    T(F9?N0.title:'??? — belum ditemukan',X0,Y0,F(800,12),F9?GD:MU);
    FS(f01,F9?LG:'rgba(147,163,196,.6)');
    FW(F9?N0.text:'Teruslah menjelajah — entri ini menanti ditemukan.',X0,Y0+15,CW,13,2);
  });
  TC('— K / ESC / KLIK UNTUK MENUTUP —',VW/2,Y9+H9-16,F(800,14),AC);
  }

  function paint(sc,s,best,ui){
  ui=ui||{};
  c.clearRect(0,0,VW,VH);
  SK(s);
  if(ui.codexOpen){
    WD(s);
    CX(s);
    return;
  }
  if(sc===SCREEN_TITLE){
    WD(s);
    FR('rgba(3,5,14,.45)',0,0,VW,VH);
    TA('center');
    T('ASTRA',VW/2,118,F(800,52),AC);
    T('CARTOGRAPHER',VW/2,168,F(800,52),'#ffffff');
    T('Petakan kesepuluh dunia Seruni dan Kala — sebelum bahan bakarmu habis.',VW/2,200,F(600,16),GD);
    T('WASD / Panah — terbang      Klik — autopilot      E — pindai planet      Spasi — laser tambang',880,246,F('',14));
    T('Tambang asteroid untuk bijih, lalu tempa di Bengkel Salvage [U]. Merapat ke Stasiun Surya untuk mengisi bahan bakar.',880,268,F('',13),MU);
    T('✦ Baru: Tantangan Harian [T] — satu misi baru setiap hari, target dan skor terbaiknya tersimpan!',880,292,f74,GD);
    const diffId=ui.difficulty||'normal';
    const diffLabel='KESULITAN: ';
    const diffW=MW(diffLabel);
    let diffX=VW/2-90;
    T(diffLabel,diffX,322,f74,MU);
    diffX+=diffW+6;
    DIFFICULTY_ORDER.forEach((id,i)=>{
      const label='['+(i+1)+'] '+(id==='easy'?'MUDAH':id==='hard'?'SULIT':'NORMAL');
      const w=MW(label);
      T(label,diffX,322,f74,id===diffId?GD:MU);
      diffX+=w+24;
    });
    const srLabel='[R] SPEEDRUN: '+(ui.speedrun?'ON':'OFF');
    T(srLabel,diffX+8,322,f74,ui.speedrun?GD:MU);
    const save=ui.save||null;
    const launchY=save?404:372;
    if(save){
      RB(c,WA(AC,.12),TITLE_CONTINUE.x,TITLE_CONTINUE.y,TITLE_CONTINUE.w,TITLE_CONTINUE.h,8);
      SL(AC,1.5);
      CK();
      const found=(save.seruni||[]).filter(Boolean).length+(save.kala||[]).filter(Boolean).length;
      T('▶ LANJUTKAN [C] — '+found+'/10 dunia · Sistem '+(save.system==='kala'?'KALA':'SERUNI'),VW/2,TITLE_CONTINUE.y+22,f74,AC);
    }
    T('— TEKAN SPASI / KLIK UNTUK MELUNCUR —',VW/2,launchY,F(800,18),AC);
    if(best>0) T('Skor terbaik: '+best,VW/2,launchY+28,f74,GD);
    if(ui.today){
      const bestTxt=ui.todayBest>0?'terbaik '+ui.todayBest:'belum ada skor hari ini';
      const streakTxt=ui.todayStreak>0?' · streak '+ui.todayStreak+' hari':'';
      T('[T] TANTANGAN HARIAN — '+ui.today.label+': '+ui.today.planets+' dunia, '+ui.today.ore+' bijih · '+bestTxt+streakTxt+' · hari baru '+(ui.dailyClock||''),VW/2,460,F(700,13),GD);
    }
    TA('left');
    return;
  }
  WD(s);
  AW(s);
  HD(s);
  PS(s,ui);
  KY(s);
  if(sc===SCREEN_PLAY&&s.guide) GU();
  if(sc===SCREEN_PAUSED){
    VL('JEDA',['Permainan dijeda.','Tekan P atau Spasi untuk melanjutkan.'],AC);
  }else if(sc===SCREEN_OVER){
    let C0;
    if(s.cause==='fuel') C0='Bahan bakar habis — kapal terdampar di kehampaan.';
    else if(s.cause==='sun') C0='Kapal terbakar oleh korona Seruni.';
    else if(s.cause==='flare') C0='Kapal hangus oleh Suar Surya — berlindung di balik planet.';
    else if(s.cause==='drone') C0='Kapal ditembak jatuh oleh bajak laut.';
    else if(s.cause==='boss') C0='Kapal dihancurkan oleh Penjaga Relik.';
    else C0='Lambung hancur — kapal karam di sabuk asteroid.';
    const C1=FC(s);
    const O0=[C0,'Dunia terpetakan: '+C1+'/10   ·   Skor: '+s.score+'   ·   Terbaik: '+best];
    if(ui.daily) O0.push('Tantangan harian: '+C1+'/'+ui.daily.planets+' dunia · '+s.ship.ore+'/'+ui.daily.ore+' bijih — target belum tercapai.');
    O0.push('Tekan Spasi / klik untuk mencoba lagi.');
    VL('MISI GAGAL',O0,RD);
  }else if(sc===SCREEN_WIN){
    const F0=ui.daily
      ?'Tantangan harian '+ui.daily.label+' selesai — target tercapai!'
      :'Kesepuluh dunia Seruni dan Kala terpetakan. Kamu Kartografer Bintang sejati.';
    const L0=[
      F0,
      'Skor: '+s.score+'   ·   Bijih: '+s.ship.ore+'   ·   Waktu: '+CL(s.time)+'   ·   Terbaik: '+best,
    ];
    if(ui.daily) L0.push('Bonus harian +'+ui.daily.bonus+' skor · terbaik hari ini: '+ui.dailyBest+' · streak '+ui.todayStreak+' hari.');
    if(s.bossDefeated) L0.push('👑 Penjaga Relik tumbang — cincin Kala menyerahkan rahasia terakhirnya. Inilah akhir yang sejati.');
    if(s.speedrun){
      const p=SPEEDRUN.parTotal;
      const u=s.time<=p;
      const d=CL(Math.abs(MF(s.time)-p));
      L0.push('SPEEDRUN: '+CL(s.time)+' vs par '+CL(p)+' — '+(u?'di bawah par '+d+'!':'di atas par '+d+'.'));
      if(s.seruniTime!==null) L0.push('Parsial Seruni: '+CL(s.seruniTime)+' vs par '+CL(SPEEDRUN.parSeruni));
      if(ui.bestSpeedrun!=null) L0.push('Waktu speedrun terbaik ('+s.difficulty+'): '+CL(ui.bestSpeedrun));
    }
    L0.push('Tekan Spasi / klik untuk menjelajah lagi.');
    VL(ui.daily?'TANTANGAN HARIAN SELESAI!':'PETA BINTANG LENGKAP!',L0,GD);
  }
  if(s.warpFlash>0){
    const FA=MN(.45,s.warpFlash*.6);
    FR(G(VW/2,VH/2,40,760,[[0,'rgba(255, 255, 255, '+FA+')'],[.5,WA(AC,FA*.6)],[1,WA(AC,0)]]),0,0,VW,VH);
  }
  TA('left');
  }

  return {draw: paint};
}
