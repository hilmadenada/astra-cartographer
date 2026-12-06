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
  function PJ(state,x,y){
  return {x:x-state.camera.x+jx,y:y-state.camera.y+jy};
  }
  function withA(hex,a){
  const r=parseInt(hex.slice(1,3),16);
  const g=parseInt(hex.slice(3,5),16);
  const b=parseInt(hex.slice(5,7),16);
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
  for(const dot of a){
  BP();
  c.arc(x+dot[0]*s,y+dot[1]*s,dot[2]*s*k,0,TAU);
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

  function CR(tile,x,y,s,c1,c2){
  for(const crater of tile.craters||[]){
  FD(c1,x+(crater[0]+.03)*s,y+(crater[1]+.04)*s,crater[2]*s);
  FD(c2,x+crater[0]*s,y+crater[1]*s,crater[2]*s*.8);
  }
  }
  function BD(tile,x,y,s,hi,lo){
  for(const band of tile.bands||[]){
  FL((band[3]?hi:lo)+band[2]+')');
  BP();
  c.ellipse(x,y+band[0]*s,s*1.05,band[1]*s,0,0,TAU);
  CF();
  }
  }
  const ground={
  lava(tile,x,y,s){
    SL('rgba(255,220,120,.85)',2);
    PL(tile.cracks||[],x,y,s);
    FL('rgba(0,0,0,.25)');
    DL(tile.dark||[],x,y,s,1);
  },
  dust(tile,x,y,s){
    BD(tile,x,y,s,'rgba(255,255,255,','rgba(0,0,0,');
    FL('rgba(0,0,0,.16)');
    DL(tile.dark||[],x,y,s,1);
  },
  ocean(tile,x,y,s){
    const vortex=tile.vortex||[0,0,0];
    SS('rgba(190,255,220,.65)');
    for(let arm=0;arm<3;arm++){
      c.lineWidth=4-arm;
      A(x+vortex[0]*s,y+vortex[1]*s,s*(.24+arm*.2),vortex[2]+arm*2.1,vortex[2]+arm*2.1+3.4);
    }
    FD('rgba(220,255,235,.9)',x+vortex[0]*s,y+vortex[1]*s,s*.09);
    FL('rgba(190,255,220,.8)');
    DL(tile.dots||[],x,y,s,1);
  },
  gas(tile,x,y,s){
    BD(tile,x,y,s,'rgba(255, 240, 200, ','rgba(120, 70, 20, ');
    if(tile.storm){
      FL('rgba(120,70,20,.30)');
      BP();
      c.ellipse(x+tile.storm[0]*s,y+tile.storm[1]*s,tile.storm[2]*s,tile.storm[3]*s,0,0,TAU);
      CF();
    }
  },
  ice(tile,x,y,s){
    CR(tile,x,y,s,'rgba(70,110,150,.55)','rgba(255,255,255,.6)');
  },
  spore(tile,x,y,s){
    FL('rgba(230,180,255,.25)');
    DL(tile.dots||[],x,y,s,2.4);
    FL('rgba(230,180,255,.85)');
    DL(tile.dots||[],x,y,s,1);
  },
  relic(tile,x,y,s){
    CR(tile,x,y,s,'rgba(0,0,0,.35)','rgba(255,255,255,.22)');
    SL('rgba(90,90,90,.6)',2);
    for(const k of tile.rings||[])K(x,y,s*k);
    FD('rgba(60,60,60,.5)',x,y,s*.14);
  },
  other(tile,x,y,s){
    FD('rgba(0,0,0,.18)',x-s*.3,y+s*.2,s*.28);
  },
  };

  function pG(planet,screen){
  const s=planet.size;
  c.save();
  BP();
  c.arc(screen.x,screen.y,s,0,TAU);
  c.clip();
  (ground[planet.kind]||ground.other)(planet.tex||{},screen.x,screen.y,s);
  c.restore();
  }

  function SK(state){
  const camera=state.camera;
  const time=state.time;
  const camX=camera.x;
  const camY=camera.y;
  FR(L(0,0,0,VH,[[0,S2],[1,SP]]),0,0,VW,VH);
  for(const neb of state.nebulae||[]){
    const nx=(neb.x+200-camX*.05+time*neb.drift)%(VW+200)-100;
    const ny=(neb.y+200-camY*.05)%(VH+200)-100;
    NB(nx,ny,neb.r,neb.a,neb.a*.85,neb.c);
    const lr=neb.r*.7;
    const lx=nx+neb.r*.3;
    const ly=ny-neb.r*.2;
    NB(lx,ly,lr,neb.a*.8,neb.a*.6,neb.c);
  }
  for(const mote of state.dust||[]){
    const x=WP(mote.x-camX*.1+time*mote.drift,VW);
    const y=WP(mote.y-camY*.1,VH);
    GA(mote.a*(.7+.3*SN(time*.6+mote.tw)));
    FD('#aebfe8',x,y,mote.size);
  }
  GA(1);
  for(const star of state.starsFar||[]){
    const x=WP(star.x-camX*.06,VW);
    const y=WP(star.y-camY*.06,VH);
    const twinkle=.4+.3*SN(time*.9+star.tw);
    GA(twinkle*.38);
    FD('#dfe8ff',x,y,star.size);
  }
  GA(1);
  for(const star of state.stars){
    const parallax=.15+star.layer*.22;
    const x=WP(star.x-camX*parallax,VW);
    const y=WP(star.y-camY*parallax,VH);
    const twinkle=.55+.45*SN(time*1.5+star.tw);
    GA(twinkle*(.5+star.layer*.25));
    FR(star.layer===2?'#cfe0ff':'#ffffff',x,y,star.size,star.size);
  }
  GA(1);
  const discs=[[1050,90,14],[240,400,10]];
  for(const disc of discs){
    const x=(disc[0]-camX*.05)%(VW+200)-100;
    const y=(disc[1]-camY*.05)%(VH+120)-60;
    RT(x,y,-.5,0,()=>{
    FL('rgba(200,210,255,.20)');
    BP();
    c.ellipse(0,0,disc[2]*2.2,disc[2]*.7,0,0,TAU);
    CF();
    FD('rgba(240,244,255,.55)',0,0,disc[2]*.45);
    });
  }
  for(const star of state.stars){
    if(star.layer!==2||star.size<1.6) continue;
    const parallax=.15+star.layer*.22;
    const x=WP(star.x-camX*parallax,VW);
    const y=WP(star.y-camY*parallax,VH);
    GA(.5+.4*SN(time*2+star.tw));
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

  function WD(state){
  const proj=(x,y)=>PJ(state,x,y);
  const shakeAmt=state.shake||0;
  jx=shakeAmt*shakeAmt*11*SN(state.time*47);
  jy=shakeAmt*shakeAmt*11*SN(state.time*39+1.7);
  const time=state.time;
  const ship=state.ship;
  const sunR=SUN.radius;
  const sys=state.system;
  const scale=state.shipScale||1;
  const sunPos=proj(SUN.x,SUN.y);
  const shipPos=proj(ship.x,ship.y);
  SL('rgba(160,180,220,.18)',500);
  K(sunPos.x,sunPos.y,1030);
  for(const rock of state.beltRocks||[]){
    const rockPos=proj(rock.x,rock.y);
    if(OFF(rockPos.x,rockPos.y,12))continue;
    RT(rockPos.x,rockPos.y,rock.rot,0,()=>{
    FR(rock.shade>.7?'rgba(205,214,238,.9)':rock.shade>.35?'rgba(140,152,178,.85)':'rgba(94,104,126,.9)',-rock.size/2,-rock.size/2,rock.size,rock.size*.72);
    });
  }
  SL('rgba(140,170,220,.13)',1);
  for(const planet of state.planets){
    K(sunPos.x,sunPos.y,planet.orbit);
  }
  const flare=flarePhase(time);
  const sunPulse=1+.03*SN(time*.8)+(flare===2?.35:flare===1?.12:0);
  const sunColor=flare===2?'#fff3c4':state.sunColor||GD;
  FR(G(sunPos.x,sunPos.y,sunR*.4,sunR*2.1*sunPulse,[[0,WA(sunColor,.55)],[.5,WA(sunColor,.18)],[1,WA(sunColor,0)]]),sunPos.x-sunR*2.2,sunPos.y-sunR*2.2,sunR*4.4,sunR*4.4);
  const sunGrad=c.createRadialGradient(sunPos.x-20,sunPos.y-20,10,sunPos.x,sunPos.y,sunR);
  sunGrad.addColorStop(0,'#fff3c4');
  sunGrad.addColorStop(.55,sunColor);
  sunGrad.addColorStop(1,WA(sunColor,.9));
  FD(sunGrad,sunPos.x,sunPos.y,sunR);
  pG({kind:'gas',size:sunR,tex:state.sunTex||{}},sunPos);
  SL(WA(sunColor,.5),3);
  for(let i=0;i<8;i++){
    const ang=(i/8)*TAU+time*.15;
    const rayLen=sunR+14+12*SN(time*1.3+i*2.1);
    LN(sunPos.x+CS(ang)*(sunR-6),sunPos.y+SN(ang)*(sunR-6),sunPos.x+CS(ang)*rayLen,sunPos.y+SN(ang)*rayLen);
  }
  if(flare){
    const fa=flare===2?.5:.22;
    const fb=flare===2?.18:.07;
    FR(G(sunPos.x,sunPos.y,0,1000,[[0,WA(GD,fa)],[.6,WA(GD,fb)],[1,WA(GD,0)]]),0,0,VW,VH);
  }
  const gatePos=proj(state.gate.x,state.gate.y);
  const gateSwirl=1+.12*SN(time*2.4);
  GL(gatePos.x,gatePos.y,4,74,[[0,WA(AC,.3)],[.6,WA(AC,.1)],[1,WA(AC,0)]],74);
  DK(WA(AC,.9),3,[14,8],gatePos.x,gatePos.y,46*gateSwirl,-time*40);
  SL('rgba(255,255,255,.45)',1.5);
  K(gatePos.x,gatePos.y,34*gateSwirl);
  GL(gatePos.x,gatePos.y,2,46,[[0,WA(AC,.35)],[1,WA(AC,0)]],46);
  SL('rgba(191,250,255,.85)',2);
  for(let i=0;i<3;i++){
    const ang=time*1.2+i*TAU/3;
    A(gatePos.x,gatePos.y,24,ang,ang+1.1);
  }
  FD('#dffaff',gatePos.x,gatePos.y,6);
  const gdx=shipPos.x-gatePos.x;
  const gdy=shipPos.y-gatePos.y;
  const gdist=HP(gdx,gdy);
  if(gdist>14&&gdist<160){
    const gux=gdx/gdist;
    const guy=gdy/gdist;
    SL(L(gatePos.x+gux*8,gatePos.y+guy*8,shipPos.x-gux*14,shipPos.y-guy*14,[[0,'rgba(223,250,255,.95)'],[1,WA(AC,0)]]),4);
    LN(gatePos.x+gux*8,gatePos.y+guy*8,shipPos.x-gux*14,shipPos.y-guy*14);
    for(let i=0;i<3;i++){
      const f=.3+i*.22;
      FD('rgba(223, 250, 255,'+(.9-f*.7).toFixed(2)+')',gatePos.x+gdx*f,gatePos.y+gdy*f,3.5-f*1.5);
    }
  }
  TC(sys==='seruni'?'✦ GERBANG WARP → KALA':'✦ GERBANG WARP → SERUNI',gatePos.x,gatePos.y-56,f71,'#9fd8ef');
  if(sys==='seruni'){
    const stationPos=proj(state.station.x,state.station.y);
    RT(stationPos.x,stationPos.y,time*.4,0,()=>{
    FR('#9fb6dd',-20,-4,40,8);
    FR(AC,-30,-9,11,18);
    FR(AC,19,-9,11,18);
    });
    FD(AC,stationPos.x,stationPos.y,5);
    TC('STASIUN SURYA',stationPos.x,stationPos.y+30,F(600,10),'#9fd8ef');
  }
  for(const planet of state.planets){
    const planetPos=proj(planet.x,planet.y);
    const planetSize=planet.size;
    if(OFF(planetPos.x,planetPos.y,120))continue;
    if(['Mahesa','Bima','Tara','Vayu','Laras'].includes(planet.name)){
      RT(planetPos.x,planetPos.y,-.35,0,()=>{
      SL(WA(planet.color,.55),7);
      BP();
      c.ellipse(0,0,planetSize*1.75,planetSize*.4,0,0,TAU);
      CK();
      });
    }
    const haloA=planet.kind==='ice'||planet.kind==='ocean'?.18:.1;
    GL(planetPos.x,planetPos.y,planetSize*.9,planetSize*1.45,[[0,'rgba(255,255,255,0)'],[.75,WA(planet.color,haloA)],[1,'rgba(255,255,255,0)']],planetSize*1.45);
    const planetGrad=c.createRadialGradient(planetPos.x-planetSize*.35,planetPos.y-planetSize*.35,planetSize*.1,planetPos.x,planetPos.y,planetSize);
    planetGrad.addColorStop(0,planet.color);
    planetGrad.addColorStop(1,planet.dark);
    FD(planetGrad,planetPos.x,planetPos.y,planetSize);
    pG(planet,planetPos);
    const shadeAng=AT(sunPos.y-planetPos.y,sunPos.x-planetPos.x)+PI;
    const shadeX=CS(shadeAng);
    const shadeY=SN(shadeAng);
    const shadeGrad=L(planetPos.x-shadeX*planetSize,planetPos.y-shadeY*planetSize,planetPos.x+shadeX*planetSize,planetPos.y+shadeY*planetSize,[[0,'rgba(2,4,12,0)'],[.55,'rgba(2,4,12,0)'],[1,'rgba(2,4,12,.5)']]);
    c.save();
    BP();
    c.arc(planetPos.x,planetPos.y,planetSize,0,TAU);
    c.clip();
    FR(shadeGrad,planetPos.x-planetSize,planetPos.y-planetSize,planetSize*2,planetSize*2);
    c.restore();
    if(state.scanning>=0&&state.planets[state.scanning]===planet){
      AR(AC,9,planetPos.x,planetPos.y,planetSize+14,-TAU/4,-TAU/4+TAU*planet.scanProgress);
      DK(WA(AC,.9),3,[10,4],planetPos.x,planetPos.y,planetSize+24);
    }
    TC((planet.discovered?'✓ ':'')+planet.name.toUpperCase(),planetPos.x,planetPos.y-planetSize-8,f72,planet.discovered?GN:'#ffffff');
    if(!planet.discovered) TC(planet.resource,planetPos.x,planetPos.y+planetSize+14,F('',10),MU);
  }
  for(const asteroid of state.asteroids){
    const rockPos=proj(asteroid.x,asteroid.y);
    if(OFF(rockPos.x,rockPos.y,60))continue;
    RT(rockPos.x,rockPos.y,asteroid.rot,0,()=>{
    BP();
    for(let i=0;i<asteroid.verts.length;i++){
      const ang=(i/asteroid.verts.length)*TAU;
      const rockR=asteroid.radius*asteroid.verts[i];
      if(i===0) MV(CS(ang)*rockR,SN(ang)*rockR);
      else LT(CS(ang)*rockR,SN(ang)*rockR);
    }
    c.closePath();
    FL(asteroid.hasOre?'#8a6f52':'#5d6472');
    CF();
    SL('rgba(0,0,0,.4)',2);
    CK();
    if(asteroid.hasOre){
      FD(GD,asteroid.radius*.2,-asteroid.radius*.15,3);
      D(-asteroid.radius*.3,asteroid.radius*.3,2.5);
    }
    });
  }
  for(const pickup of state.pickups){
    const pickupPos=proj(pickup.x,pickup.y);
    const bob=SN(time*5+pickup.x)*2;
    if(pickup.kind==='ore'){
      RT(pickupPos.x,pickupPos.y+bob,PI/4,0,()=>{
      FR(GD,-5,-5,10,10);
      });
    }else{
      FD(AC,pickupPos.x,pickupPos.y+bob,7);
      TA('center');
      T('F',pickupPos.x,pickupPos.y+bob+3,F(700,9),'#04060f');
    }
  }
  SL(C7,4+2*ship.craft.laser);
  c.shadowColor=AC;
  c.shadowBlur=16;
  for(const laser of state.lasers){
    const laserHead=proj(laser.x,laser.y);
    const laserTail=proj(laser.x-laser.vx*.06,laser.y-laser.vy*.06);
    LN(laserTail.x,laserTail.y,laserHead.x,laserHead.y);
  }
  c.shadowBlur=0;
  for(const mote of state.particles){
    const motePos=proj(mote.x,mote.y);
    GA(MX(0,mote.life/mote.max));
    FD(mote.color,motePos.x,motePos.y,mote.size);
  }
  GA(1);
  if(state.comet){
    const comet=state.comet;
    const cometPos=proj(comet.x,comet.y);
    const tail=200;
    const tailX=cometPos.x-Math.sign(comet.vx)*tail;
    const tailY=cometPos.y-(comet.vy/Math.abs(comet.vx))*tail;
    SL(L(cometPos.x,cometPos.y,tailX,tailY,[[0,'rgba(255,217,122,1)'],[1,'rgba(255,217,122,0)']]),7);
    LN(cometPos.x,cometPos.y,tailX,tailY);
    GL(cometPos.x,cometPos.y,2,52,[[0,'rgba(255,240,180,.95)'],[.4,'rgba(255,200,90,.5)'],[1,'rgba(255,200,90,0)']],52);
    FD('#fff6d8',cometPos.x,cometPos.y,7);
    TC('☄ KOMET EMAS',cometPos.x,cometPos.y-32,f71,'#ffd97a');
  }
  if(state.anomaly){
    const anomaly=state.anomaly;
    const anomalyPos=proj(anomaly.x,anomaly.y);
    const anomalyPulse=1+.15*SN(time*3);
    const isDebris=anomaly.kind==='debris';
    const anomalyCol=isDebris?'255, 200, 87':'192, 132, 252';
    const anomalyCol2=isDebris?'255, 220, 130':'216, 180, 254';
    DK('rgba('+anomalyCol+', 0.85)',isDebris?3:2,[8,6],anomalyPos.x,anomalyPos.y,30*anomalyPulse);
    SS('rgba('+anomalyCol+', 0.35)');
    K(anomalyPos.x,anomalyPos.y,44*anomalyPulse);
    GL(anomalyPos.x,anomalyPos.y,2,30,[[0,'rgba('+anomalyCol2+', 0.7)'],[1,'rgba('+anomalyCol+', 0)']],30);
    TC(anomaly.kind==='signal'?'?':anomaly.kind==='debris'?'◆':'≋',anomalyPos.x,anomalyPos.y+6,F(700,16),isDebris?GD:'#e9d5ff');
    TC('◈ '+anomaly.name.toUpperCase(),anomalyPos.x,anomalyPos.y-40,f71,isDebris?GD:'#d8b4fe');
    if(isDebris&&anomaly.reward)TC('+'+anomaly.reward+' BIJIH',anomalyPos.x,anomalyPos.y+62,f81,GD);
    if(anomaly.kind==='signal'&&anomaly.progress>0){
      AR(AC,4,anomalyPos.x,anomalyPos.y,36,-TAU/4,-TAU/4+TAU*anomaly.progress);
    }
  }
  if(sys==='kala'&&state.storm){
    const storm=state.storm;
    const stormPos=proj(storm.x,storm.y);
    DK(WA(RD,.9),3,[10,8],stormPos.x,stormPos.y,storm.radius,-time*30);
    SS('rgba(255,107,107,.3)');
    K(stormPos.x,stormPos.y,storm.radius+12);
    for(const rock of storm.rocks){
      const rockAng=rock.a+time*rock.w;
      RT(stormPos.x+CS(rockAng)*rock.r,stormPos.y+SN(rockAng)*rock.r,rock.rot+time*rock.spin,0,()=>{
      BP();
      for(let i=0;i<7;i++){
        const an=i/7*TAU;
        const r=rock.size*rock.verts[i];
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
    for(const ore of storm.ores){
      if(ore.taken)continue;
      const oreX=stormPos.x+CS(ore.a)*ore.r;
      const oreY=stormPos.y+SN(ore.a)*ore.r;
      const oreGlow=20+3*SN(time*3);
      GL(oreX,oreY,2,oreGlow,[[0,'rgba(255,200,87,.8)'],[1,'rgba(255,200,87,0)']],oreGlow);
      RT(oreX,oreY,PI/4,0,()=>{
      FR(GD,-6,-6,12,12);
      SL('#8a6a2f',1.5);
      c.strokeRect(-6,-6,12,12);
      });
      TC('+10',oreX,oreY+24,f81,GD);
    }
    TC('⚠ BADAI ASTEROID · +30 BIJIH',stormPos.x,stormPos.y-storm.radius-14,f71,RD);
  }
  if(sys==='kala'&&state.vortex){
    const vortex=state.vortex;
    const vortexPos=proj(vortex.x,vortex.y);
    const vortexR=vortex.radius;
    const vortexSwirl=1+.1*SN(time*2.2);
    GL(vortexPos.x,vortexPos.y,4,vortexR*1.5,[[0,WA(C7,.4)],[.6,WA(C7,.12)],[1,WA(C7,0)]],vortexR*1.5);
    SS(WA(C7,.85));
    for(let arm=0;arm<3;arm++){
      c.lineWidth=5-arm;
      A(vortexPos.x,vortexPos.y,vortexR*(.3+arm*.28)*vortexSwirl,time*(.9+arm*.2)+arm*2.1,time*(.9+arm*.2)+arm*2.1+4.2);
    }
    DK(vortex.armed?WA(C7,.9):WA(C7,.35),2,[10,6],vortexPos.x,vortexPos.y,vortexR+30,-time*50);
    FD('#bffaff',vortexPos.x,vortexPos.y,6);
    TC('✦ PUSARAN GRAVITASI',vortexPos.x,vortexPos.y-vortexR-42,f71,'#9fe8f5');
    if(vortex.sling){
      SL('#bffaff',3);
      A(vortexPos.x,vortexPos.y,vortexR+42,PI/2,PI);
      SL('rgba(191,250,255,.55)',2);
      A(vortexPos.x,vortexPos.y,vortexR+58,PI*.62,PI*.9);
      const arrowX=vortexPos.x;
      const arrowY=vortexPos.y+vortexR+42;
      const arrowAng=PI/4;
      FL('#bffaff');
      DM([[arrowX+CS(arrowAng)*14,arrowY+SN(arrowAng)*14],[arrowX+CS(arrowAng+2.6)*10,arrowY+SN(arrowAng+2.6)*10],[arrowX+CS(arrowAng-2.6)*10,arrowY+SN(arrowAng-2.6)*10]]);
      TC('+12 DATA',vortexPos.x-(vortexR+85)*.7071,vortexPos.y+(vortexR+85)*.7071,f81,'#bffaff');
      SL('rgba(255,209,102,.6)',2);
      BP();
      for(let j=0;j<=20;j++){
        const ang=.6+j*.225;
        const ringR=vortexR*(.92-j*.035);
        const px=vortexPos.x+CS(ang)*ringR;
        const py=vortexPos.y+SN(ang)*ringR;
        if(j)LT(px,py);
        else MV(px,py);
      }
      CK();
      for(let i=0;i<6;i++){
        FD('rgba(255,209,102,'+(55+i*8)/100+')',vortexPos.x+CS(.6+i*.9)*vortexR*(.92-i*.14),vortexPos.y+SN(.6+i*.9)*vortexR*(.92-i*.14),3.5+i*.5);
      }
      SL('rgba(255,209,102,.85)',2);
      for(const j of[2,10,18]){
        const ang=.6+j*.225;
        const ringR=vortexR*(.92-j*.035);
        const px=vortexPos.x+CS(ang)*ringR;
        const py=vortexPos.y+SN(ang)*ringR;
        const headLen=vortexR*.1556;
        const headAng=AT(CS(ang)*ringR-SN(ang)*headLen,-SN(ang)*ringR-CS(ang)*headLen);
        BP();
        MV(px+CS(headAng+2.5)*8,py+SN(headAng+2.5)*8);
        LT(px,py);
        LT(px+CS(headAng-2.5)*8,py+SN(headAng-2.5)*8);
        CK();
      }
    }
  }
  if(sys==='kala'&&state.oldStation){
    const station=state.oldStation;
    const stationPos=proj(station.x,station.y);
    if(stationPos.x>-160&&stationPos.x<VW+160&&stationPos.y>-160&&stationPos.y<VH+160){
      const blink=.5+.5*SN(time*3);
      if(station.salvaged)GA(.45);
      RT(stationPos.x,stationPos.y,-.12,0,()=>{
      FR('#7a5c38',-52,-5,104,10);
      FR('#3a4a5a',-52,-24,34,9);
      FR('#8a6a42',-16,-14,32,28);
      RT(35,16,.5,0,()=>{
      FR('#2c3844',-17,-4,34,9);
      });
      SL('rgba(0,0,0,.5)',1.5);
      c.strokeRect(-16,-14,32,28);
      GL(12,-14,1,12,[[0,'rgba(255,179,71,'+(.25+.5*blink).toFixed(2)+')'],[1,'rgba(255,179,71,0)']],12);
      FD(FM,12,-14,3);
      });
      FD('rgba(120,120,130,.8)',stationPos.x+58,stationPos.y+26,2);
      D(stationPos.x+62,stationPos.y+18,1.5);
      GA(1);
      TC('✦ STASIUN TUA',stationPos.x,stationPos.y-44,f71,FM);
      TC(station.salvaged?'SUDAH DIBONGKAR':'BONGKAR +18 BIJIH',stationPos.x,stationPos.y+40,F('',10),MU);
      if(station.salvaged)T('+18 BIJIH · +10 DATA',stationPos.x+78,stationPos.y,f71,GD);
      if(station.progress>0){
        AR(FM,4,stationPos.x,stationPos.y,64,-TAU/4,-TAU/4+TAU*station.progress);
      }
    }
  }
  // Ghost wreck: lives in Seruni; a staged Kala frame may borrow it.
  if(state.ghost&&(sys==='seruni'||state.ghost.staged)){
    const ghost=state.ghost;
    const ghostPos=proj(ghost.x,ghost.y);
    if(ghostPos.x>-160&&ghostPos.x<VW+160&&ghostPos.y>-160&&ghostPos.y<VH+160){
      const blink=.5+.5*SN(time*1.8);
      if(ghost.looted)GA(.45);
      RT(ghostPos.x,ghostPos.y,-.12,0,()=>{
      FR('#2c3844',-46,-6,84,12);
      FR('#1e2833',-46,-6,20,12);
      FR('#3d4c5e',38,-4,14,8);
      SL('rgba(0,0,0,.5)',1.5);
      c.strokeRect(-46,-6,84,12);
      SL('#4a5a6a',3);
      LN(-8,-6,-20,-34);
      FR('rgba(125,249,255,.25)',-30,-30,16,10);
      if(!ghost.looted){
        GL(30,-10,1,12,[[0,'rgba(125,249,255,'+(.25+.6*blink).toFixed(2)+')'],[1,'rgba(125,249,255,0)']],12);
        GA(.2+.8*blink);
        FD('#9fe8f5',30,-10,3);
      }
      });
      GA(1);
      TC('✦ KAPAL HANTU',ghostPos.x,ghostPos.y-44,f71,'#9fe8f5');
      TC(ghost.looted?'SUDAH DIJARAH':'JARAH +25 BIJIH',ghostPos.x,ghostPos.y+40,F('',10),ghost.looted?MU:GD);
      if(ghost.looted)T('+25 BIJIH',ghostPos.x+78,ghostPos.y,f71,GD);
      if(ghost.progress>0){
        AR(C7,4,ghostPos.x,ghostPos.y,64,-TAU/4,-TAU/4+TAU*ghost.progress);
      }
    }
  }
  // Cargo hauler: same Seruni home, same staged-frame rule.
  if(state.cargo&&(sys==='seruni'||state.cargo.staged)){
    const cargo=state.cargo;
    const cargoPos=proj(cargo.x,cargo.y);
    if(cargoPos.x>-160&&cargoPos.x<VW+160&&cargoPos.y>-160&&cargoPos.y<VH+160){
      const blink=.5+.5*SN(time*2.4);
      if(cargo.looted)GA(.45);
      RT(cargoPos.x,cargoPos.y,-.12,0,()=>{
      FR('#6e4a2f',-52,-8,104,16);
      FR('#5a3a24',-52,-8,20,16);
      FR('#a06a35',-40,-26,28,18);
      FR('#8a5a2e',-8,-26,28,18);
      FR('#b57a3a',24,-26,24,18);
      SL('rgba(0,0,0,.5)',1.5);
      c.strokeRect(-52,-8,104,16);
      SL('#8a6a42',3);
      LN(30,-8,44,-34);
      if(!cargo.looted){
        GL(44,-34,1,12,[[0,'rgba(255,209,102,'+(.25+.6*blink).toFixed(2)+')'],[1,'rgba(255,209,102,0)']],12);
        GA(.2+.8*blink);
        FD(C9,44,-34,3);
      }
      });
      GA(1);
      TC('✦ KAPAL KARGO',cargoPos.x,cargoPos.y-44,f71,GN);
      TC(cargo.looted?'SUDAH DIJARAH':'JARAH +40 BIJIH',cargoPos.x,cargoPos.y+40,F('',10),cargo.looted?MU:GD);
      if(cargo.looted)T('+40 BIJIH',cargoPos.x+78,cargoPos.y,f71,GD);
      if(cargo.progress>0){
        AR(GN,4,cargoPos.x,cargoPos.y,64,-TAU/4,-TAU/4+TAU*cargo.progress);
      }
    }
  }
  function DR(dronePos,drone,label,sc){
    RT(dronePos.x,dronePos.y,AT(ship.y-drone.y,ship.x-drone.x),sc||1,()=>{
    FL(RD);
    DM([[15,0],[-11,-10],[-6,0],[-11,10]]);
    });
    for(let h=0;h<3;h++){
      FD(h<drone.hp?RD:'rgba(255,255,255,.18)',dronePos.x-8+h*8,dronePos.y+18,2);
    }
    TC(label,dronePos.x,dronePos.y+30,F(700,9),'#ff9a9a');
  }
  if(sys==='seruni'){
    for(const drone of state.drones){
      const dronePos=proj(drone.x,drone.y);
      if(OFF(dronePos.x,dronePos.y,60))continue;
      if(drone.aggro){
        SL('rgba(255,107,107,.85)',2);
        K(dronePos.x,dronePos.y,26+3*SN(time*6));
        TC('!',dronePos.x,dronePos.y-22,F(800,14),RD);
      }
      DR(dronePos,drone,'BAJAK LAUT');
    }
  }
  if(sys==='kala'&&state.bossDrones){
    for(const drone of state.bossDrones){
      const dronePos=proj(drone.x,drone.y);
      if(OFF(dronePos.x,dronePos.y,60))continue;
      DR(dronePos,drone,'PENGAWAL',1.4);
    }
  }
  if(state.wreck){
    const wreckPos=proj(state.wreck.x,state.wreck.y);
    RT(wreckPos.x,wreckPos.y,.6,1.4,()=>{
    FL('rgba(255,107,107,.38)');
    DM([[15,0],[-11,-10],[-6,0],[-11,10]]);
    SL('rgba(20,8,8,.75)',1.5);
    BP();
    MV(-7,-7);
    LT(1,0);
    LT(-4,8);
    CK();
    });
    FD('rgba(120,120,130,.8)',wreckPos.x-18,wreckPos.y+12,2);
    D(wreckPos.x+16,wreckPos.y-10,2);
    D(wreckPos.x+20,wreckPos.y+9,1.5);
  }
  if(state.boss){
    const boss=state.boss;
    const bossPos=proj(boss.x,boss.y);
    const renderScale=BOSS.renderScale;
    const bossR=BOSS.radius*renderScale;
    const enraged=boss.phase>=2;
    if(boss.mode==='telegraph'){
      const aimPos=proj(boss.aimX,boss.aimY);
      SL(WA(RD,.8),2);
      SD([10,6]);
      LO(-time*80);
      LN(bossPos.x,bossPos.y,aimPos.x,aimPos.y);
      SD([]);
      SS(WA(RD,.6));
      K(aimPos.x,aimPos.y,18+4*SN(time*8));
    }
    RT(bossPos.x,bossPos.y,time*.6,0,()=>{
    DK(enraged?WA(RD,.8):WA(C9,.7),2,[12,8],0,0,bossR+14*renderScale);
    });
    RT(bossPos.x,bossPos.y,AT(ship.y-boss.y,ship.x-boss.x),0,()=>{
    FL(L(-bossR,0,bossR,0,[[0,enraged?'#7a1f16':'#8a6a1a'],[.5,enraged?'#ff5a4e':C9],[1,enraged?'#7a1f16':'#8a6a1a']]));
    DM([[bossR,0],[0,-bossR*.75],[-bossR*.8,0],[0,bossR*.75]]);
    SL('rgba(255,240,180,.8)',1.5);
    CK();
    if(enraged){
      SL('rgba(60,8,4,.85)',2);
      BP();
      MV(-bossR*.6,-bossR*.2);
      LT(-bossR*.1,bossR*.2);
      LT(bossR*.3,-bossR*.3);
      LT(bossR*.6,bossR*.1);
      CK();
    }
    });
    const coreGlow=boss.vulnerable?.95:.45;
    GL(bossPos.x,bossPos.y,1,16*renderScale,[[0,'rgba(255, 240, 200, '+coreGlow+')'],[.5,WA(C9,coreGlow*.6)],[1,WA(C9,0)]],16*renderScale);
    FD(boss.vulnerable?'#fff6d8':C9,bossPos.x,bossPos.y,boss.vulnerable?7*renderScale:5*renderScale);
    const bw=72;
    const bx=bossPos.x-bw/2;
    const by=bossPos.y-bossR-26;
    RB(c,'rgba(255,255,255,.15)',bx,by,bw,7,3.5);
    for(let h=0;h<BOSS.hp;h++){
      FR(h<boss.hp?C9:'rgba(255,255,255,.12)',bx+2+h*((bw-4)/BOSS.hp),by+1.5,(bw-4)/BOSS.hp-2,4);
    }
    TC('👑 PENJAGA RELIK · FASE '+boss.phase,bossPos.x,by-6,f81,enraged?'#ff8a80':C9);
  }
  for(const shot of state.bossShots||[]){
    const shotPos=proj(shot.x,shot.y);
    if(shot.drone){
      const vel=HP(shot.vx,shot.vy)||1;
      const ux=shot.vx/vel;
      const uy=shot.vy/vel;
      SL('rgba(255,107,107,.9)',3);
      LN(shotPos.x-ux*90,shotPos.y-uy*90,shotPos.x,shotPos.y);
      RT(shotPos.x,shotPos.y,AT(uy,ux),0,()=>{
      FL('#ffd7d7');
      DM([[12,0],[-8,-4.5],[-12,0],[-8,4.5]]);
      });
      continue;
    }
    GL(shotPos.x,shotPos.y,1,12,[[0,'rgba(255,220,220,.95)'],[.4,WA(RD,.6)],[1,WA(RD,0)]],12);
    FD(RD,shotPos.x,shotPos.y,4.5);
  }
  if(state.scanning>=0){
    const planet=state.planets[state.scanning];
    const planetPos=proj(planet.x,planet.y);
    c.save();
    SL(AC,10);
    c.shadowColor=AC;
    c.shadowBlur=36;
    SD([18,4]);
    LO(-time*60);
    LN(shipPos.x,shipPos.y,planetPos.x,planetPos.y);
    c.restore();
  }
  if(state.waypoint){
    const wayPos=proj(state.waypoint.x,state.waypoint.y);
    SL(AC,1.5);
    SD([5,4]);
    K(wayPos.x,wayPos.y,12+2*SN(time*4));
    SD([]);
    WX(wayPos.x,wayPos.y);
  }
  for(const trailBit of state.trail||[]){
    const trailPos=proj(trailBit.x,trailBit.y);
    GA(MX(0,trailBit.life/trailBit.max)*.75);
    FD(FM,trailPos.x,trailPos.y,(1+3.5*(trailBit.life/trailBit.max))*(1+.5*ship.craft.engine));
  }
  GA(1);
  const speed=HP(ship.vx,ship.vy);
  if(speed>240){
    const ux=ship.vx/speed;
    const uy=ship.vy/speed;
    SL('rgba(180,210,255,.22)',1.5);
    for(let i=0;i<4;i++){
      const lineX=(i*97+time*300)%260-40;
      const lineY=(i*61)%90-45;
      const startX=shipPos.x-ux*lineX-uy*lineY;
      const startY=shipPos.y-uy*lineX+ux*lineY;
      LN(startX,startY,startX-ux*34,startY-uy*34);
    }
  }
  RT(shipPos.x,shipPos.y,ship.angle,scale,()=>{
  if(ship.invulnerable>0&&MF(time*12)%2===0){
    GA(.35);
  }
  if(ship.thrusting){
    GL(-14,0,1,26,[[0,'rgba(255,179,71,.5)'],[1,'rgba(255,179,71,0)']],26);
    const flameLen=12+6*SN(time*30);
    FL(L(-14,0,-14-flameLen,0,[[0,'#ffe08a'],[1,'rgba(255,120,40,0)']]));
    DM([[-13,-5],[-14-flameLen,0],[-13,5]]);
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
  if(ship.relicShield){
    const shieldPulse=1+.12*SN(time*3);
    SL(GD,3);
    SD([8,6]);
    K(shipPos.x,shipPos.y,30*scale*shieldPulse);
    SD([]);
    GL(shipPos.x,shipPos.y,2,30*scale,[[0,'rgba(255,220,130,.7)'],[1,'rgba(255,200,87,0)']],30*scale);
    const labelY=shipPos.y-30*scale-(state.won?40:24);
    FR('rgba(4,8,20,.7)',shipPos.x-46,labelY,92,15);
    TC('PERISAI RELIK',shipPos.x,labelY+12,f71,GD);
  }
  }

  function AW(s){
  if(s.targetPlanet<0) return;
  const planet=s.planets[s.targetPlanet];
  if(planet.discovered) return;
  const screenPos=PJ(s,planet.x,planet.y);
  if(screenPos.x>0&&screenPos.x<SX&&screenPos.y>TH&&screenPos.y<VH-22) return;
  const hubX=490;
  const hubY=240;
  const ang=AT(screenPos.y-hubY,screenPos.x-hubX);
  const arrowX=MX(24,MN(SX-24,hubX+CS(ang)*430));
  const arrowY=MX(TH+24,MN(VH-46,hubY+SN(ang)*190));
  const dist=MX(0,MR(HP(s.ship.x-planet.x,s.ship.y-planet.y)-planet.size));
  RT(arrowX,arrowY,ang,0,()=>{
  FL(AC);
  DM([[12,0],[-8,-8],[-4,0],[-8,8]]);
  });
  TC(planet.name.toUpperCase()+' · '+dist,arrowX,arrowY+22,f71,AC);
  }

  function HD(s){
  FR('rgba(4,8,20,.82)',0,0,VW,TH);
  FR(PE,0,TH,VW,1);
  const ship=s.ship;
  TA('left');
  TB('middle');
  T('ASTRA CARTOGRAPHER',12,TH/2+1,F(800,15),AC);
  T('SISTEM '+(s.systemName||'SERUNI'),12,TH-8,F('',10),MU);
  let x=210;
  function cap(text,w){
    T(text,x,11,F(700,10),MU);
    x+=w;
  }
  function val(text){
    T(text,x,26,f74);
  }
  cap('BAHAN BAKAR',118);
  MT(c,x,15,84,9,ship.fuel/ship.fuelMax,ship.fuel<=25?RD:AC);
  T(''+MC(ship.fuel),x+90,20,f72,ship.fuel<=25?RD:TX);
  x+=128;
  cap('LAMBUNG',92);
  MT(c,x,15,70,9,ship.hull/ship.hullMax,ship.hull<=30?RD:GN);
  T(''+MX(0,MC(ship.hull)),x+76,20,f72);
  x+=108;
  cap('BIJIH',64);
  val('⛏ '+ship.ore);
  x+=64;
  if(!s.dataCollapsed){
    cap('DATA',56);
    val('◈ '+ship.data);
    x+=56;
  }
  const found=FC(s);
  cap('PETA',52);
  val(found+'/10');
  x+=56;
  T(s.speedrun?'SPEEDRUN':'WAKTU',x,11,F(700,10),MU);
  T(CL(s.time),x,26,F(700,13));
  x+=62;
  T('SKOR',x,11,F(700,10),MU);
  const shown=s.over||s.won?s.score:MF(ship.data*10+ship.ore*5);
  T(''+shown,x,26,f74,GD);
  T('M'+ship.craft.engine+'·L'+ship.craft.laser+'·H'+ship.craft.hull,x+40,26,f71,GD);
  const owned=['tank','shield','laser','scanner'].filter((id)=>ship.upgrades[id]).length;
  x+=98;
  T('UPG',x,11,F(700,10),MU);
  for(let i=0;i<4;i++){
    FD(i<owned?GD:'rgba(255,255,255,.18)',x+8+i*13,24,4.5);
  }
  const diffLabel={easy:'MUDAH',normal:'NORMAL',hard:'SULIT'}[s.difficulty]||'NORMAL';
  T(diffLabel,x+62,20,F(800,10),s.difficulty==='hard'?RD:s.difficulty==='easy'?GN:MU);
  }

  function FW(text,x,y,maxW,lh,maxLines){
  maxLines=maxLines||99;
  const words=text.split(' ');
  let line='';
  let row=y;
  let lines=1;
  for(const w of words){
    const test=line?line+' '+w:w;
    if(MW(test)>maxW&&line){
      c.fillText(line,x,row);
      line=w;
      row+=lh;
      lines+=1;
      if(lines>=maxLines){
        let tail=line;
        while(tail.length>1&&MW(tail+'…')>maxW) tail=tail.slice(0,-1);
        c.fillText(tail+'…',x,row);
        return lines;
      }
    }else line=test;
  }
  c.fillText(line,x,row);
  return lines;
  }

  function PS(s,ui){
  ui=ui||{};
  const planets=s.planets;
  FR(PN,SX,TH+1,VW-SX,VH-TH-1);
  FR(PE,SX,TH+1,1,VH-TH-1);
  const px=SX+12;
  const pw=VW-SX-24;
  TA('left');
  TB('alphabetic');
  T(ui.daily?'✦ TANTANGAN HARIAN':'✦ MISI',px,TH+20,f81,GD);
  const found=FC(s);
  const goal=s.won
    ?'Peta bintang lengkap!'
    :ui.daily
      ?'Tantangan harian — '+found+'/'+ui.daily.planets+' dunia · '+s.ship.ore+'/'+ui.daily.ore+' bijih.'
      :found===0
        ?'Terbang ke planet, tekan E untuk memindai.'
        :'Petakan '+(10-found)+' dunia lagi untuk melengkapi peta.';
  FS(F('',12),TX);
  FW(goal,px,TH+38,pw,15);
  let row=TH+62;
  if(s.craftOpen&&!s.won&&!s.over){
    row+=8;
    FR('rgba(255,200,87,.16)',px,row,pw,100);
    T('⚙ BENGKEL SALVAGE — tekan 5/6/7',px+8,row+16,f81,GD);
    let trackY=row+34;
    for(const track of CRAFT_TRACKS){
      const lvl=s.ship.craft[track.id]||0;
      const cost=lvl>=3?null:track.costs[lvl];
      const afford=cost!==null&&s.ship.ore>=cost;
      T('['+track.key+'] '+track.name+' '+'●'.repeat(lvl)+'○'.repeat(3-lvl)+' — '+(cost===null?'MAKS ✓':cost+' bijih'),px+8,trackY,f01,cost===null?GN:afford?TX:MU);
      trackY+=15;
    }
    T('Bijih: '+s.ship.ore+' · U untuk menutup',px+8,trackY+2,f01,MU);
    row+=110;
  }
  if(s.targetPlanet>=0&&!planets[s.targetPlanet].discovered){
    const planet=planets[s.targetPlanet];
    const dist=MX(0,MR(HP(s.ship.x-planet.x,s.ship.y-planet.y)-planet.size));
    T('◎ TARGET',px,row,f81,AC);
    row+=16;
    T(planet.name+' — '+planet.resource,px,row,F(700,13));
    row+=16;
    T('Jarak '+dist+' · dalam jangkauan: '+(dist<SHIP.scanRange?'YA — tekan E':'mendekat…'),px,row,f01,MU);
    row+=8;
  }
  if(s.scanning>=0){
    row+=14;
    T('MEMINDAI…',px,row,f71,AC);
    row+=8;
    MT(c,px,row,pw,8,planets[s.scanning].scanProgress,AC);
    row+=14;
  }
  if(s.anomaly&&!s.won&&!s.over){
    const anomaly=s.anomaly;
    const anomalyDist=MX(0,MR(HP(s.ship.x-anomaly.x,s.ship.y-anomaly.y)));
    row+=12;
    T('◈ ANOMALI',px,row,f81,'#c084fc');
    row+=16;
    T(anomaly.name+' — jarak '+anomalyDist,px,row,f72);
    row+=15;
    FS(f01,MU);
    const hintLines=FW(anomaly.hint,px,row,pw,13,2);
    row+=hintLines*13;
    if(anomaly.kind==='signal'&&anomaly.progress>0){
      row+=4;
      MT(c,px,row,pw,8,anomaly.progress,'#c084fc');
      row+=8;
    }
    row+=4;
  }
  if(s.chainActive&&s.anomaly&&s.anomaly.chain){
    row+=12;
    T('⛓ RANTAI '+(s.anomaly.chainStep+1)+'/3',px,row,f81,'#ffd97a');
    row+=15;
    FS(f01,TX);
    const chainLines=FW('Langkah '+(s.anomaly.chainStep+1)+' dari 3 — selesaikan untuk bonus akhir.',px,row,pw,13,2);
    row+=chainLines*13;
    row+=4;
  }
  if(s.system==='seruni'&&planets.every((planet)=>planet.discovered)&&!s.won){
    row+=12;
    T('✦ GERBANG WARP',px,row,f81,AC);
    row+=15;
    FS(f01,TX);
    const gateLines=FW('Seruni lengkap! Terbang ke gerbang di timur laut untuk ke Sistem Kala.',px,row,pw,13,2);
    row+=gateLines*13;
    row+=4;
  }
  if(s.docked&&!s.won&&!s.over){
    row+=12;
    T('⚙ BENGKEL STASIUN — tekan 1-4',px,row,f81,GD);
    row+=6;
    FR(PE,px,row,pw,1);
    row+=15;
    for(const upgrade of UPGRADES){
      const owned=s.ship.upgrades[upgrade.id];
      const afford=s.ship.ore>=upgrade.cost;
      T('['+upgrade.key+'] '+upgrade.name+' — '+(owned?'✓ TERPASANG':upgrade.cost+' bijih'),px,row,f01,owned?GN:afford?TX:MU);
      row+=15;
    }
    row+=2;
  }
  if(!s.logCollapsed){
    row+=12;
    T('▤ LOG PENEMUAN',px,row,f81,GD);
    row+=6;
    FR(PE,px,row,pw,1);
    row+=16;
    const entries=s.log.slice(-6);
    for(const entry of entries){
      T(CL(entry.t),px,row,f01,MU);
      FL(LG);
      const lines=FW(entry.text,px+34,row,pw-34,13,2);
      row+=4+lines*13;
      if(row>VH-178) break;
    }
  }
  if(!s.mapCollapsed){
    const mapY=VH-158;
    T('⌖ PETA SISTEM',px,mapY,f81,GD);
    const mapW=pw;
    const mapH=118;
    const mapX=px;
    const mapTop=mapY+8;
    RB(c,'rgba(255,255,255,.05)',mapX,mapTop,mapW,mapH,6);
    SS(PE);
    CK();
    const scaleX=mapW/WORLD.width;
    const scaleY=mapH/WORLD.height;
    FD(GD,mapX+SUN.x*scaleX,mapTop+SUN.y*scaleY,4);
    for(const planet of planets){
      FD(planet.discovered?GN:'#8b93a3',mapX+planet.x*scaleX,mapTop+planet.y*scaleY,planet.discovered?4:3);
    }
    if(s.system==='seruni'){
      FR(AC,mapX+s.station.x*scaleX-2,mapTop+s.station.y*scaleY-2,4,4);
    }
    SS(AC);
    K(mapX+s.gate.x*scaleX,mapTop+s.gate.y*scaleY,4);
    if(s.system==='kala'&&s.vortex){
      FD(C7,mapX+s.vortex.x*scaleX,mapTop+s.vortex.y*scaleY,3);
    }
    if(s.system==='kala'&&s.oldStation){
      FR(s.oldStation.salvaged?'rgba(255,179,71,.35)':FM,mapX+s.oldStation.x*scaleX-2,mapTop+s.oldStation.y*scaleY-2,4,4);
    }
    if(s.system==='seruni'&&s.ghost){
      FR(s.ghost.looted?'rgba(125,249,255,.35)':C7,mapX+s.ghost.x*scaleX-2,mapTop+s.ghost.y*scaleY-2,4,4);
    }
    if(s.system==='seruni'&&s.cargo){
      FR(s.cargo.looted?'rgba(111,227,165,.35)':GN,mapX+s.cargo.x*scaleX-2,mapTop+s.cargo.y*scaleY-2,4,4);
    }
    if(s.anomaly){
      RT(mapX+s.anomaly.x*scaleX,mapTop+s.anomaly.y*scaleY,PI/4,0,()=>{
      FR('#c084fc',-3,-3,6,6);
      });
    }
    FD('#ffffff',mapX+s.ship.x*scaleX,mapTop+s.ship.y*scaleY,3.5);
    SS('rgba(255,255,255,.8)');
    K(mapX+s.ship.x*scaleX,mapTop+s.ship.y*scaleY,6);
    SS(WA(AC,.5));
    c.strokeRect(mapX+s.camera.x*scaleX,mapTop+s.camera.y*scaleY,SX*scaleX,VH*scaleY);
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
  const flare=flarePhase(s.time);
  if(flare)TC(flare===2?'⚠ SUAR SURYA — BERLINDUNG DI BALIK PLANET!':'⚠ SUAR SURYA SEBENTAR LAGI — CARI PLANET!',250,TH+44,f72,flare===2?GD:OR);
  }

  function GU(){
  FR('rgba(3,5,14,.78)',0,0,VW,VH);
  const panelW=680;
  const panelH=340;
  const panelX=(VW-panelW)/2;
  const panelY=64;
  RB(c,PN,panelX,panelY,panelW,panelH,12);
  SL(GD,2);
  CK();
  TA('center');
  T('✦ PANDUAN AWAL — SS LONTARA',VW/2,panelY+40,F(800,22),GD);
  const lines=[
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
  let row=panelY+74;
  for(const line of lines){
    T(line,VW/2,row,F('',14));
    row+=26;
  }
  T('— TEKAN SPASI / KLIK UNTUK MULAI —',VW/2,panelY+panelH-28,F(800,16),AC);
  TA('left');
  }

  function VL(title,lines,accent){
  FR('rgba(3,5,14,.3)',0,0,VW,VH);
  TA('center');
  T(title,VW/2,168,F(800,44),accent);
  let row=206;
  for(const line of lines){
    T(line,VW/2,row,F('',15));
    row+=24;
  }
  }

  function CX(s){
  FR('rgba(3,5,14,.82)',0,0,VW,VH);
  const panelW=900;
  const panelH=440;
  const panelX=(VW-panelW)/2;
  const panelY=20;
  RB(c,PN,panelX,panelY,panelW,panelH,12);
  SL(GD,2);
  CK();
  TA('center');
  T('📖 CODEX — CATATAN PENJELAJAH',VW/2,panelY+36,F(800,22),GD);
  const unlocked=CODEX.filter((note)=>s.codex&&s.codex[note.id]).length;
  T(unlocked+'/'+CODEX.length+' entri ditemukan — petakan dunia, tangkap komet, dan kalahkan Penjaga Relik untuk melengkapinya.',VW/2,panelY+58,F('',12),MU);
  TA('left');
  const colW=(panelW-72)/2;
  const colLeft=panelX+24;
  const colRight=panelX+24+colW+24;
  CODEX.forEach((note,i)=>{
    const colIdx=i<7?0:1;
    const rowIdx=i<7?i:i-7;
    const cellX=colIdx===0?colLeft:colRight;
    const cellY=panelY+82+rowIdx*46;
    const found=s.codex&&s.codex[note.id];
    T(found?note.title:'??? — belum ditemukan',cellX,cellY,F(800,12),found?GD:MU);
    FS(f01,found?LG:'rgba(147,163,196,.6)');
    FW(found?note.text:'Teruslah menjelajah — entri ini menanti ditemukan.',cellX,cellY+15,colW,13,2);
  });
  TC('— K / ESC / KLIK UNTUK MENUTUP —',VW/2,panelY+panelH-16,F(800,14),AC);
  }

  function paint(screen,s,best,ui){
  ui=ui||{};
  c.clearRect(0,0,VW,VH);
  SK(s);
  if(ui.codexOpen){
    WD(s);
    CX(s);
    return;
  }
  if(screen===SCREEN_TITLE){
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
  if(screen===SCREEN_PLAY&&s.guide) GU();
  if(screen===SCREEN_PAUSED){
    VL('JEDA',['Permainan dijeda.','Tekan P atau Spasi untuk melanjutkan.'],AC);
  }else if(screen===SCREEN_OVER){
    let cause;
    if(s.cause==='fuel') cause='Bahan bakar habis — kapal terdampar di kehampaan.';
    else if(s.cause==='sun') cause='Kapal terbakar oleh korona Seruni.';
    else if(s.cause==='flare') cause='Kapal hangus oleh Suar Surya — berlindung di balik planet.';
    else if(s.cause==='drone') cause='Kapal ditembak jatuh oleh bajak laut.';
    else if(s.cause==='boss') cause='Kapal dihancurkan oleh Penjaga Relik.';
    else cause='Lambung hancur — kapal karam di sabuk asteroid.';
    const charted=FC(s);
    const overLines=[cause,'Dunia terpetakan: '+charted+'/10   ·   Skor: '+s.score+'   ·   Terbaik: '+best];
    if(ui.daily) overLines.push('Tantangan harian: '+charted+'/'+ui.daily.planets+' dunia · '+s.ship.ore+'/'+ui.daily.ore+' bijih — target belum tercapai.');
    overLines.push('Tekan Spasi / klik untuk mencoba lagi.');
    VL('MISI GAGAL',overLines,RD);
  }else if(screen===SCREEN_WIN){
    const first=ui.daily
      ?'Tantangan harian '+ui.daily.label+' selesai — target tercapai!'
      :'Kesepuluh dunia Seruni dan Kala terpetakan. Kamu Kartografer Bintang sejati.';
    const lines=[
      first,
      'Skor: '+s.score+'   ·   Bijih: '+s.ship.ore+'   ·   Waktu: '+CL(s.time)+'   ·   Terbaik: '+best,
    ];
    if(ui.daily) lines.push('Bonus harian +'+ui.daily.bonus+' skor · terbaik hari ini: '+ui.dailyBest+' · streak '+ui.todayStreak+' hari.');
    if(s.bossDefeated) lines.push('👑 Penjaga Relik tumbang — cincin Kala menyerahkan rahasia terakhirnya. Inilah akhir yang sejati.');
    if(s.speedrun){
      const par=SPEEDRUN.parTotal;
      const under=s.time<=par;
      const delta=CL(Math.abs(MF(s.time)-par));
      lines.push('SPEEDRUN: '+CL(s.time)+' vs par '+CL(par)+' — '+(under?'di bawah par '+delta+'!':'di atas par '+delta+'.'));
      if(s.seruniTime!==null) lines.push('Parsial Seruni: '+CL(s.seruniTime)+' vs par '+CL(SPEEDRUN.parSeruni));
      if(ui.bestSpeedrun!=null) lines.push('Waktu speedrun terbaik ('+s.difficulty+'): '+CL(ui.bestSpeedrun));
    }
    lines.push('Tekan Spasi / klik untuk menjelajah lagi.');
    VL(ui.daily?'TANTANGAN HARIAN SELESAI!':'PETA BINTANG LENGKAP!',lines,GD);
  }
  if(s.warpFlash>0){
    const flashA=MN(.45,s.warpFlash*.6);
    FR(G(VW/2,VH/2,40,760,[[0,'rgba(255, 255, 255, '+flashA+')'],[.5,WA(AC,flashA*.6)],[1,WA(AC,0)]]),0,0,VW,VH);
  }
  TA('left');
  }

  return {draw: paint};
}
