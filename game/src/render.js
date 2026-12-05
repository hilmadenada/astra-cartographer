// All the painting for Astra Cartographer: the sky, the Seruni system, the ship,
// the HUD bar, the side panel with the discovery log and minimap, and the title,
// pause and end screens. One canvas at 1280x480 logical pixels, scaled by CSS.
// Draw-only: it reads the world state and never changes it.
import {
  BOSS, CODEX, DIFFICULTY_ORDER, FONT, PALETTE, SHIP, SPEEDRUN, SUN,
  TITLE_CONTINUE, UPGRADES, VIEW, WORLD,
} from './config.js';
import { CRAFT_TRACKS } from './upgrades.js';

export const SCREEN_TITLE='title';
export const SCREEN_PLAY='play';
export const SCREEN_PAUSED='paused';
export const SCREEN_OVER='over';
export const SCREEN_WIN='win';

const TAU=Math.PI*2;
const SIDE_X=980;
const TOP_H=38;

function rbox(c,x,y,w,h,r){
  c.beginPath();
  c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);
  c.arcTo(x,y,x+w,y,r);
  c.closePath();
}

function clock(t){
  const m=Math.floor(t/60);
  const s=Math.floor(t%60);
  return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}

function meter(c,x,y,w,h,f,col,bg){
  c.fillStyle=bg||'rgba(255,255,255,0.12)';
  rbox(c,x,y,w,h,h/2);
  c.fill();
  if(f>0){
    c.fillStyle=col;
    rbox(c,x,y,Math.max(h,w*Math.min(1,f)),h,h/2);
    c.fill();
  }
}

export function createRenderer(canvas){
  const c=canvas.getContext('2d');
  canvas.width=VIEW.width;
  canvas.height=VIEW.height;
  let jx=0;
  let jy=0;

  function wrap(v,m){v%=m;return v<0?v+m:v;}

  function proj(s,x,y){return {x:x-s.camera.x+jx,y:y-s.camera.y+jy};}

  function withA(hex,a){
    const r=parseInt(hex.slice(1,3),16);
    const g=parseInt(hex.slice(3,5),16);
    const b=parseInt(hex.slice(5,7),16);
    return 'rgba('+r+', '+g+', '+b+', '+a+')';
  }

  function dots(x,y,s,list){
    for(const d of list){
      c.beginPath();
      c.arc(x+d[0]*s,y+d[1]*s,d[2],0,TAU);
      c.fill();
    }
  }

  // Surface detail per world kind, drawn clipped to the planet disc.
  const ground={
    lava(p,x,y,s){
      const t=p.tex||{};
      c.strokeStyle='rgba(255, 220, 120, 0.85)';
      c.lineWidth=2;
      for(const line of t.cracks||[]){
        c.beginPath();
        c.moveTo(x+line[0][0]*s,y+line[0][1]*s);
        for(let k=1;k<line.length;k+=1)c.lineTo(x+line[k][0]*s,y+line[k][1]*s);
        c.stroke();
      }
      c.fillStyle='rgba(0,0,0,0.25)';
      for(const d of t.dark||[]){
        c.beginPath();
        c.arc(x+d[0]*s,y+d[1]*s,d[2]*s,0,TAU);
        c.fill();
      }
    },
    dust(p,x,y,s){
      const t=p.tex||{};
      for(const b of t.bands||[]){
        c.fillStyle=b[3]?'rgba(255,255,255,'+b[2]+')':'rgba(0,0,0,'+b[2]+')';
        c.beginPath();
        c.ellipse(x,y+b[0]*s,s*1.05,b[1]*s,0,0,TAU);
        c.fill();
      }
      c.fillStyle='rgba(0,0,0,0.16)';
      for(const d of t.dark||[]){
        c.beginPath();
        c.arc(x+d[0]*s,y+d[1]*s,d[2]*s,0,TAU);
        c.fill();
      }
    },
    ocean(p,x,y,s){
      const t=p.tex||{};
      const v=t.vortex||[0,0,0];
      c.strokeStyle='rgba(190, 255, 220, 0.65)';
      for(let arm=0;arm<3;arm+=1){
        c.lineWidth=4-arm;
        c.beginPath();
        c.arc(x+v[0]*s,y+v[1]*s,s*(0.24+arm*0.2),v[2]+arm*2.1,v[2]+arm*2.1+3.4);
        c.stroke();
      }
      c.fillStyle='rgba(220, 255, 235, 0.9)';
      c.beginPath();
      c.arc(x+v[0]*s,y+v[1]*s,s*0.09,0,TAU);
      c.fill();
      c.fillStyle='rgba(190, 255, 220, 0.8)';
      for(const d of t.dots||[]){
        c.beginPath();
        c.arc(x+d[0]*s,y+d[1]*s,d[2]*s,0,TAU);
        c.fill();
      }
    },
    gas(p,x,y,s){
      const t=p.tex||{};
      for(const b of t.bands||[]){
        c.fillStyle=b[3]?'rgba(255, 240, 200, '+b[2]+')':'rgba(120, 70, 20, '+b[2]+')';
        c.beginPath();
        c.ellipse(x,y+b[0]*s,s*1.05,b[1]*s,0,0,TAU);
        c.fill();
      }
      if(t.storm){
        c.fillStyle='rgba(120, 70, 20, 0.30)';
        c.beginPath();
        c.ellipse(x+t.storm[0]*s,y+t.storm[1]*s,t.storm[2]*s,t.storm[3]*s,0,0,TAU);
        c.fill();
      }
    },
    ice(p,x,y,s){
      const t=p.tex||{};
      for(const cr of t.craters||[]){
        c.fillStyle='rgba(70, 110, 150, 0.55)';
        c.beginPath();
        c.arc(x+(cr[0]+0.03)*s,y+(cr[1]+0.04)*s,cr[2]*s,0,TAU);
        c.fill();
        c.fillStyle='rgba(255,255,255,0.6)';
        c.beginPath();
        c.arc(x+cr[0]*s,y+cr[1]*s,cr[2]*s*0.8,0,TAU);
        c.fill();
      }
    },
    spore(p,x,y,s){
      const t=p.tex||{};
      c.fillStyle='rgba(230, 180, 255, 0.25)';
      for(const d of t.dots||[]){
        c.beginPath();
        c.arc(x+d[0]*s,y+d[1]*s,d[2]*s*2.4,0,TAU);
        c.fill();
      }
      c.fillStyle='rgba(230, 180, 255, 0.85)';
      for(const d of t.dots||[]){
        c.beginPath();
        c.arc(x+d[0]*s,y+d[1]*s,d[2]*s,0,TAU);
        c.fill();
      }
    },
    relic(p,x,y,s){
      const t=p.tex||{};
      for(const cr of t.craters||[]){
        c.fillStyle='rgba(0,0,0,0.35)';
        c.beginPath();
        c.arc(x+(cr[0]+0.03)*s,y+(cr[1]+0.04)*s,cr[2]*s,0,TAU);
        c.fill();
        c.fillStyle='rgba(255,255,255,0.22)';
        c.beginPath();
        c.arc(x+cr[0]*s,y+cr[1]*s,cr[2]*s*0.8,0,TAU);
        c.fill();
      }
      c.strokeStyle='rgba(90, 90, 90, 0.6)';
      c.lineWidth=2;
      for(const k of t.rings||[]){
        c.beginPath();
        c.arc(x,y,s*k,0,TAU);
        c.stroke();
      }
      c.fillStyle='rgba(60, 60, 60, 0.5)';
      c.beginPath();
      c.arc(x,y,s*0.14,0,TAU);
      c.fill();
    },
    other(p,x,y,s){
      c.fillStyle='rgba(0,0,0,0.18)';
      c.beginPath();
      c.arc(x-s*.3,y+s*.2,s*.28,0,TAU);
      c.fill();
    },
  };

  function paintGround(p,pos){
    const s=p.size;
    c.save();
    c.beginPath();
    c.arc(pos.x,pos.y,s,0,TAU);
    c.clip();
    (ground[p.kind]||ground.other)(p,pos.x,pos.y,s);
    c.restore();
  }

  function paintSky(s){
    const cam=s.camera;
    const g=c.createLinearGradient(0,0,0,VIEW.height);
    g.addColorStop(0,PALETTE.space2);
    g.addColorStop(1,PALETTE.space);
    c.fillStyle=g;
    c.fillRect(0,0,VIEW.width,VIEW.height);
    // Seeded nebulae: soft clouds behind everything, slow parallax.
    for(const n of s.nebulae||[]){
      const nx=(n.x+200-cam.x*.05+s.time*n.drift)%(VIEW.width+200)-100;
      const ny=(n.y+200-cam.y*.05)%(VIEW.height+200)-100;
      const g2=c.createRadialGradient(nx,ny,10,nx,ny,n.r);
      g2.addColorStop(0,'rgba('+n.c+', '+n.a+')');
      g2.addColorStop(.45,'rgba('+n.c+', '+(n.a*.85)+')');
      g2.addColorStop(1,'rgba('+n.c+', 0)');
      c.fillStyle=g2;
      c.fillRect(nx-n.r,ny-n.r,n.r*2,n.r*2);
      // Second lobe: an offset puff of the same cloud.
      const lr=n.r*.7,lx=nx+n.r*.3,ly=ny-n.r*.2;
      const lo=c.createRadialGradient(lx,ly,10,lx,ly,lr);
      lo.addColorStop(0,'rgba('+n.c+', '+(n.a*.8)+')');
      lo.addColorStop(.45,'rgba('+n.c+', '+(n.a*.6)+')');
      lo.addColorStop(1,'rgba('+n.c+', 0)');
      c.fillStyle=lo;
      c.fillRect(lx-lr,ly-lr,lr*2,lr*2);
    }
    // Drifting dust: soft motes sliding slowly against the camera — depth in the void.
    for(const d of s.dust||[]){
      const x=wrap(d.x-cam.x*.1+s.time*d.drift,VIEW.width);
      const y=wrap(d.y-cam.y*.1,VIEW.height);
      c.globalAlpha=d.a*(.7+.3*Math.sin(s.time*.6+d.tw));
      c.fillStyle='#aebfe8';
      c.beginPath();
      c.arc(x,y,d.size,0,TAU);
      c.fill();
    }
    c.globalAlpha=1;
    // A far layer of big soft stars, barely moving with the camera.
    for(const st of s.starsFar||[]){
      const x=wrap(st.x-cam.x*.06,VIEW.width);
      const y=wrap(st.y-cam.y*.06,VIEW.height);
      const tw=.4+.3*Math.sin(s.time*.9+st.tw);
      c.globalAlpha=tw*.38;
      c.fillStyle='#dfe8ff';
      c.beginPath();
      c.arc(x,y,st.size,0,TAU);
      c.fill();
    }
    c.globalAlpha=1;
    for(const st of s.stars){
      const par=.15+st.layer*.22;
      const x=wrap(st.x-cam.x*par,VIEW.width);
      const y=wrap(st.y-cam.y*par,VIEW.height);
      const tw=.55+.45*Math.sin(s.time*1.5+st.tw);
      c.globalAlpha=tw*(.5+st.layer*.25);
      c.fillStyle=st.layer===2?'#cfe0ff':'#ffffff';
      c.fillRect(x,y,st.size,st.size);
    }
    c.globalAlpha=1;
    // Two far spiral galaxies: small bright cores with a faint tilted disc.
    const gal=[[1050,90,14],[240,400,10]];
    for(const q of gal){
      const x=(q[0]-cam.x*.05)%(VIEW.width+200)-100;
      const y=(q[1]-cam.y*.05)%(VIEW.height+120)-60;
      c.save();
      c.translate(x,y);
      c.rotate(-.5);
      c.fillStyle='rgba(200, 210, 255, 0.20)';
      c.beginPath();
      c.ellipse(0,0,q[2]*2.2,q[2]*.7,0,0,TAU);
      c.fill();
      c.fillStyle='rgba(240, 244, 255, 0.55)';
      c.beginPath();
      c.arc(0,0,q[2]*.45,0,TAU);
      c.fill();
      c.restore();
    }
    // A few bright stars get a cross flare for sparkle.
    for(const st of s.stars){
      if(st.layer!==2||st.size<1.6) continue;
      const par=.15+st.layer*.22;
      const x=wrap(st.x-cam.x*par,VIEW.width);
      const y=wrap(st.y-cam.y*par,VIEW.height);
      c.globalAlpha=.5+.4*Math.sin(s.time*2+st.tw);
      c.strokeStyle='#cfe0ff';
      c.lineWidth=1;
      c.beginPath();
      c.moveTo(x-5,y);
      c.lineTo(x+5,y);
      c.moveTo(x,y-5);
      c.lineTo(x,y+5);
      c.stroke();
    }
    c.globalAlpha=1;
  }

  function paintWorld(s){
    // Frame shake from trauma (it decays inside the world step).
    const sh=s.shake||0;
    jx=sh*sh*11*Math.sin(s.time*47);
    jy=sh*sh*11*Math.sin(s.time*39+1.7);
    // The belt band: a faint ring where the rocks live.
    const bc=proj(s,SUN.x,SUN.y);
    c.strokeStyle='rgba(160, 180, 220, 0.18)';
    c.lineWidth=500;
    c.beginPath();
    c.arc(bc.x,bc.y,1030,0,TAU);
    c.stroke();
    // The belt's dense rock field: small varied stones along the band, scenery only.
    for(const r of s.beltRocks||[]){
      const pos=proj(s,r.x,r.y);
      if(pos.x<-12||pos.x>VIEW.width+12||pos.y<-12||pos.y>VIEW.height+12) continue;
      c.fillStyle=r.shade>.7?'rgba(205, 214, 238, 0.9)':r.shade>.35?'rgba(140, 152, 178, 0.85)':'rgba(94, 104, 126, 0.9)';
      c.save();
      c.translate(pos.x,pos.y);
      c.rotate(r.rot);
      c.fillRect(-r.size/2,-r.size/2,r.size,r.size*.72);
      c.restore();
    }
    // Orbit rings.
    c.strokeStyle='rgba(140, 170, 220, 0.13)';
    c.lineWidth=1;
    for(const p of s.planets){
      const o=proj(s,SUN.x,SUN.y);
      c.beginPath();
      c.arc(o.x,o.y,p.orbit,0,TAU);
      c.stroke();
    }
    // The sun, breathing glow and all — gold in Seruni, ember-red in Kala.
    const sun=proj(s,SUN.x,SUN.y);
    const pulse=1+.03*Math.sin(s.time*.8);
    const sunCol=s.sunColor||'#ffc857';
    const glow=c.createRadialGradient(sun.x,sun.y,SUN.radius*.4,sun.x,sun.y,SUN.radius*2.1*pulse);
    glow.addColorStop(0,withA(sunCol,.55));
    glow.addColorStop(.5,withA(sunCol,.18));
    glow.addColorStop(1,withA(sunCol,0));
    c.fillStyle=glow;
    c.fillRect(sun.x-SUN.radius*2.2,sun.y-SUN.radius*2.2,SUN.radius*4.4,SUN.radius*4.4);
    const sg=c.createRadialGradient(sun.x-20,sun.y-20,10,sun.x,sun.y,SUN.radius);
    sg.addColorStop(0,'#fff3c4');
    sg.addColorStop(.55,sunCol);
    sg.addColorStop(1,withA(sunCol,.9));
    c.fillStyle=sg;
    c.beginPath();
    c.arc(sun.x,sun.y,SUN.radius,0,TAU);
    c.fill();
    // Solar granulation: the same seeded bands a gas giant wears, clipped to the disc.
    paintGround({kind:'gas',size:SUN.radius,tex:s.sunTex||{}},sun);
    // Solar flares: spinning spikes that breathe with time.
    c.strokeStyle=withA(sunCol,.5);
    c.lineWidth=3;
    for(let i=0;i<8;i+=1){
      const a=(i/8)*TAU+s.time*.15;
      const len=SUN.radius+14+12*Math.sin(s.time*1.3+i*2.1);
      c.beginPath();
      c.moveTo(sun.x+Math.cos(a)*(SUN.radius-6),sun.y+Math.sin(a)*(SUN.radius-6));
      c.lineTo(sun.x+Math.cos(a)*len,sun.y+Math.sin(a)*len);
      c.stroke();
    }

    // The warp gate: a swirling ring in the north-east corner, the door into Kala.
    const g=proj(s,s.gate.x,s.gate.y);
    const swirl=1+.12*Math.sin(s.time*2.4);
    c.strokeStyle='rgba(87, 214, 255, 0.9)';
    c.lineWidth=3;
    c.setLineDash([14,8]);
    c.lineDashOffset=-s.time*40;
    c.beginPath();
    c.arc(g.x,g.y,46*swirl,0,TAU);
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle='rgba(255, 255, 255, 0.45)';
    c.lineWidth=1.5;
    c.beginPath();
    c.arc(g.x,g.y,34*swirl,0,TAU);
    c.stroke();
    const gg=c.createRadialGradient(g.x,g.y,2,g.x,g.y,46);
    gg.addColorStop(0,'rgba(87, 214, 255, 0.35)');
    gg.addColorStop(1,'rgba(87, 214, 255, 0)');
    c.fillStyle=gg;
    c.beginPath();
    c.arc(g.x,g.y,46,0,TAU);
    c.fill();
    c.font='700 11px '+FONT;
    c.textAlign='center';
    c.fillStyle='#9fd8ef';
    c.fillText(s.system==='seruni'?'✦ GERBANG WARP → KALA':'✦ GERBANG WARP → SERUNI',g.x,g.y-56);
    c.textAlign='left';

    // Solar station — it circles Seruni's sun only, so it appears in Seruni alone.
    if(s.system==='seruni'){
      const st=proj(s,s.station.x,s.station.y);
      c.save();
      c.translate(st.x,st.y);
      c.rotate(s.time*.4);
      c.fillStyle='#9fb6dd';
      c.fillRect(-20,-4,40,8);
      c.fillStyle='#57d6ff';
      c.fillRect(-30,-9,11,18);
      c.fillRect(19,-9,11,18);
      c.restore();
      c.fillStyle='#57d6ff';
      c.beginPath();
      c.arc(st.x,st.y,5,0,TAU);
      c.fill();
      c.font='600 10px '+FONT;
      c.textAlign='center';
      c.fillStyle='#9fd8ef';
      c.fillText('STASIUN SURYA',st.x,st.y+30);
      c.textAlign='left';
    }

    // The planets.
    for(const p of s.planets){
      const pos=proj(s,p.x,p.y);
      if(pos.x<-120||pos.x>VIEW.width+120||pos.y<-120||pos.y>VIEW.height+120) continue;
      // Rings on the ringed worlds, in each world's own colour: the gas giants
      // Mahesa and Vayu, dusty Bima, spore-ringed Laras, and golden Tara of the Kala ring.
      if(p.name==='Mahesa'||p.name==='Bima'||p.name==='Tara'||p.name==='Vayu'||p.name==='Laras'){
        c.save();
        c.translate(pos.x,pos.y);
        c.rotate(-.35);
        c.strokeStyle=withA(p.color,.55);
        c.lineWidth=7;
        c.beginPath();
        c.ellipse(0,0,p.size*1.75,p.size*.4,0,0,TAU);
        c.stroke();
        c.restore();
      }
      // Atmosphere halo tinted in the world's own colour — stronger on ice and ocean worlds.
      const haloA=p.kind==='ice'||p.kind==='ocean'?.18:.1;
      const halo=c.createRadialGradient(pos.x,pos.y,p.size*.9,pos.x,pos.y,p.size*1.45);
      halo.addColorStop(0,'rgba(255,255,255,0)');
      halo.addColorStop(.75,withA(p.color,haloA));
      halo.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=halo;
      c.beginPath();
      c.arc(pos.x,pos.y,p.size*1.45,0,TAU);
      c.fill();
      const pg=c.createRadialGradient(pos.x-p.size*.35,pos.y-p.size*.35,p.size*.1,pos.x,pos.y,p.size);
      pg.addColorStop(0,p.color);
      pg.addColorStop(1,p.dark);
      c.fillStyle=pg;
      c.beginPath();
      c.arc(pos.x,pos.y,p.size,0,TAU);
      c.fill();
      // Surface detail: each kind reads differently at a glance.
      paintGround(p,pos);
      // Terminator shadow: the night side, away from the sun, so the disc reads as a sphere.
      const ta=Math.atan2(sun.y-pos.y,sun.x-pos.x)+Math.PI,tx=Math.cos(ta),ty=Math.sin(ta);
      const tg=c.createLinearGradient(pos.x-tx*p.size,pos.y-ty*p.size,pos.x+tx*p.size,pos.y+ty*p.size);
      tg.addColorStop(0,'rgba(2, 4, 12, 0)');
      tg.addColorStop(.55,'rgba(2, 4, 12, 0)');
      tg.addColorStop(1,'rgba(2, 4, 12, 0.5)');
      c.save();
      c.beginPath();
      c.arc(pos.x,pos.y,p.size,0,TAU);
      c.clip();
      c.fillStyle=tg;
      c.fillRect(pos.x-p.size,pos.y-p.size,p.size*2,p.size*2);
      c.restore();
      // Scan ring while a scan runs.
      if(s.scanning>=0&&s.planets[s.scanning]===p){
        c.strokeStyle=PALETTE.accent;
        c.lineWidth=9;
        c.beginPath();
        c.arc(pos.x,pos.y,p.size+14,-TAU/4,-TAU/4+TAU*p.scanProgress);
        c.stroke();
        c.strokeStyle='rgba(87, 214, 255, 0.9)';
        c.lineWidth=3;
        c.setLineDash([10,4]);
        c.beginPath();
        c.arc(pos.x,pos.y,p.size+24,0,TAU);
        c.stroke();
        c.setLineDash([]);
      }
      // Name label plus charted mark.
      c.font='700 12px '+FONT;
      c.textAlign='center';
      c.fillStyle=p.discovered?PALETTE.green:'#ffffff';
      c.fillText((p.discovered?'✓ ':'')+p.name.toUpperCase(),pos.x,pos.y-p.size-8);
      if(!p.discovered){
        c.font='10px '+FONT;
        c.fillStyle=PALETTE.muted;
        c.fillText(p.resource,pos.x,pos.y+p.size+14);
      }
    }

    // The asteroids.
    for(const a of s.asteroids){
      const pos=proj(s,a.x,a.y);
      if(pos.x<-60||pos.x>VIEW.width+60||pos.y<-60||pos.y>VIEW.height+60) continue;
      c.save();
      c.translate(pos.x,pos.y);
      c.rotate(a.rot);
      c.beginPath();
      for(let i=0;i<a.verts.length;i+=1){
        const ang=(i/a.verts.length)*TAU;
        const r=a.radius*a.verts[i];
        if(i===0) c.moveTo(Math.cos(ang)*r,Math.sin(ang)*r);
        else c.lineTo(Math.cos(ang)*r,Math.sin(ang)*r);
      }
      c.closePath();
      c.fillStyle=a.hasOre?'#8a6f52':'#5d6472';
      c.fill();
      c.strokeStyle='rgba(0,0,0,0.4)';
      c.lineWidth=2;
      c.stroke();
      if(a.hasOre){
        c.fillStyle='#ffc857';
        c.beginPath();
        c.arc(a.radius*.2,-a.radius*.15,3,0,TAU);
        c.fill();
        c.beginPath();
        c.arc(-a.radius*.3,a.radius*.3,2.5,0,TAU);
        c.fill();
      }
      c.restore();
    }

    // The pickups.
    for(const p of s.pickups){
      const pos=proj(s,p.x,p.y);
      const bob=Math.sin(s.time*5+p.x)*2;
      if(p.kind==='ore'){
        c.fillStyle='#ffc857';
        c.save();
        c.translate(pos.x,pos.y+bob);
        c.rotate(Math.PI/4);
        c.fillRect(-5,-5,10,10);
        c.restore();
      }else{
        c.fillStyle='#57d6ff';
        c.beginPath();
        c.arc(pos.x,pos.y+bob,7,0,TAU);
        c.fill();
        c.fillStyle='#04060f';
        c.font='700 9px '+FONT;
        c.textAlign='center';
        c.fillText('F',pos.x,pos.y+bob+3);
      }
    }

    // The lasers — wider with the forged laser level: L0 4, L1 6, L2 8, L3 10.
    c.strokeStyle='#7df9ff';
    c.lineWidth=4+2*s.ship.craft.laser;
    c.shadowColor='#57d6ff';
    c.shadowBlur=16;
    for(const l of s.lasers){
      const a=proj(s,l.x,l.y);
      const b=proj(s,l.x-l.vx*.06,l.y-l.vy*.06);
      c.beginPath();
      c.moveTo(b.x,b.y);
      c.lineTo(a.x,a.y);
      c.stroke();
    }
    c.shadowBlur=0;

    // The particles.
    for(const p of s.particles){
      const pos=proj(s,p.x,p.y);
      c.globalAlpha=Math.max(0,p.life/p.max);
      c.fillStyle=p.color;
      c.beginPath();
      c.arc(pos.x,pos.y,p.size,0,TAU);
      c.fill();
    }
    c.globalAlpha=1;

    // The golden comet: bright head, tail fading along its path.
    if(s.comet){
      const cm=s.comet;
      const cp=proj(s,cm.x,cm.y);
      const tail=200;
      const tx=cp.x-Math.sign(cm.vx)*tail;
      const ty=cp.y-(cm.vy/Math.abs(cm.vx))*tail;
      const cg=c.createLinearGradient(cp.x,cp.y,tx,ty);
      cg.addColorStop(0,'rgba(255, 217, 122, 1)');
      cg.addColorStop(1,'rgba(255, 217, 122, 0)');
      c.strokeStyle=cg;
      c.lineWidth=7;
      c.beginPath();
      c.moveTo(cp.x,cp.y);
      c.lineTo(tx,ty);
      c.stroke();
      const cg2=c.createRadialGradient(cp.x,cp.y,2,cp.x,cp.y,52);
      cg2.addColorStop(0,'rgba(255, 240, 180, 0.95)');
      cg2.addColorStop(.4,'rgba(255, 200, 90, 0.5)');
      cg2.addColorStop(1,'rgba(255, 200, 90, 0)');
      c.fillStyle=cg2;
      c.beginPath();
      c.arc(cp.x,cp.y,52,0,TAU);
      c.fill();
      c.fillStyle='#fff6d8';
      c.beginPath();
      c.arc(cp.x,cp.y,7,0,TAU);
      c.fill();
      c.font='700 11px '+FONT;
      c.textAlign='center';
      c.fillStyle='#ffd97a';
      c.fillText('☄ KOMET EMAS',cp.x,cp.y-32);
      c.textAlign='left';
    }

    // Side-mission anomaly: a pulsing violet ring, kind glyph and label.
    if(s.anomaly){
      const an=s.anomaly;
      const ap=proj(s,an.x,an.y);
      const pulse=1+.15*Math.sin(s.time*3);
      c.strokeStyle='rgba(192, 132, 252, 0.85)';
      c.lineWidth=2;
      c.setLineDash([8,6]);
      c.beginPath();
      c.arc(ap.x,ap.y,30*pulse,0,TAU);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle='rgba(192, 132, 252, 0.35)';
      c.beginPath();
      c.arc(ap.x,ap.y,44*pulse,0,TAU);
      c.stroke();
      const ag=c.createRadialGradient(ap.x,ap.y,2,ap.x,ap.y,30);
      ag.addColorStop(0,'rgba(216, 180, 254, 0.7)');
      ag.addColorStop(1,'rgba(192, 132, 252, 0)');
      c.fillStyle=ag;
      c.beginPath();
      c.arc(ap.x,ap.y,30,0,TAU);
      c.fill();
      c.fillStyle='#e9d5ff';
      c.font='700 16px '+FONT;
      c.textAlign='center';
      c.fillText(an.kind==='signal'?'?':an.kind==='debris'?'◆':'≋',ap.x,ap.y+6);
      c.font='700 11px '+FONT;
      c.fillStyle='#d8b4fe';
      c.fillText('◈ '+an.name.toUpperCase(),ap.x,ap.y-40);
      c.textAlign='left';
      // Progress ring for a signal anomaly being resolved.
      if(an.kind==='signal'&&an.progress>0){
        c.strokeStyle=PALETTE.accent;
        c.lineWidth=4;
        c.beginPath();
        c.arc(ap.x,ap.y,36,-TAU/4,-TAU/4+TAU*an.progress);
        c.stroke();
      }
    }

    // Pirate drones: small red hunters, warning ring when they close in.
    if(s.system==='seruni'){
      for(const d of s.drones){
        const dp=proj(s,d.x,d.y);
        if(dp.x<-60||dp.x>VIEW.width+60||dp.y<-60||dp.y>VIEW.height+60) continue;
        if(d.aggro){
          c.strokeStyle='rgba(255,107,107,.85)';
          c.lineWidth=2;
          c.beginPath();
          c.arc(dp.x,dp.y,26+3*Math.sin(s.time*6),0,TAU);
          c.stroke();
          c.fillStyle='#ff6b6b';
          c.font='800 14px '+FONT;
          c.textAlign='center';
          c.fillText('!',dp.x,dp.y-22);
          c.textAlign='left';
        }
        c.save();
        c.translate(dp.x,dp.y);
        c.rotate(Math.atan2(s.ship.y-d.y,s.ship.x-d.x));
        c.fillStyle='#ff6b6b';
        c.beginPath();
        c.moveTo(15,0);
        c.lineTo(-11,-10);
        c.lineTo(-6,0);
        c.lineTo(-11,10);
        c.closePath();
        c.fill();
        c.restore();
        // Health pips: three laser hits wreck a drone.
        for(let h=0;h<3;h+=1){
          c.fillStyle=h<d.hp?'#ff6b6b':'rgba(255,255,255,0.18)';
          c.beginPath();
          c.arc(dp.x-8+h*8,dp.y+18,2,0,TAU);
          c.fill();
        }
        c.font='700 9px '+FONT;
        c.textAlign='center';
        c.fillStyle='#ff9a9a';
        c.fillText('BAJAK LAUT',dp.x,dp.y+30);
        c.textAlign='left';
      }
    }

    // The Relic Guardian: a big angular sentinel circling Tara, core open
    // while it winds up its next shot.
    if(s.boss){
      const b=s.boss;
      const bp=proj(s,b.x,b.y);
      // Render-only scale: the body reads twice as big as the 34 px hitbox.
      const rs=BOSS.renderScale, vr=BOSS.radius*rs;
      // From phase 2 on the Guardian is enraged: cracked, red-glowing body.
      const enraged=b.phase>=2;
      // Telegraph: a dashed aim line to the locked shot spot.
      if(b.mode==='telegraph'){
        const ap=proj(s,b.aimX,b.aimY);
        c.strokeStyle='rgba(255, 107, 107, 0.8)';
        c.lineWidth=2;
        c.setLineDash([10,6]);
        c.lineDashOffset=-s.time*80;
        c.beginPath();
        c.moveTo(bp.x,bp.y);
        c.lineTo(ap.x,ap.y);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle='rgba(255, 107, 107, 0.6)';
        c.beginPath();
        c.arc(ap.x,ap.y,18+4*Math.sin(s.time*8),0,TAU);
        c.stroke();
      }
      // Spinning outer ring.
      c.save();
      c.translate(bp.x,bp.y);
      c.rotate(s.time*.6);
      c.strokeStyle=enraged?'rgba(255, 107, 107, 0.8)':'rgba(255, 209, 102, 0.7)';
      c.lineWidth=2;
      c.setLineDash([12,8]);
      c.beginPath();
      c.arc(0,0,vr+14*rs,0,TAU);
      c.stroke();
      c.restore();
      c.setLineDash([]);
      // The angular body.
      c.save();
      c.translate(bp.x,bp.y);
      c.rotate(Math.atan2(s.ship.y-b.y,s.ship.x-b.x));
      const body=c.createLinearGradient(-vr,0,vr,0);
      const g0=enraged?'#7a1f16':'#8a6a1a',g1=enraged?'#ff5a4e':'#ffd166';
      body.addColorStop(0,g0);
      body.addColorStop(.5,g1);
      body.addColorStop(1,g0);
      c.fillStyle=body;
      c.beginPath();
      c.moveTo(vr,0);
      c.lineTo(0,-vr*.75);
      c.lineTo(-vr*.8,0);
      c.lineTo(0,vr*.75);
      c.closePath();
      c.fill();
      c.strokeStyle='rgba(255, 240, 180, 0.8)';
      c.lineWidth=1.5;
      c.stroke();
      // A jagged crack across the enraged body.
      if(enraged){
        c.strokeStyle='rgba(60, 8, 4, 0.85)';
        c.lineWidth=2;
        c.beginPath();
        c.moveTo(-vr*.6,-vr*.2);
        c.lineTo(-vr*.1,vr*.2);
        c.lineTo(vr*.3,-vr*.3);
        c.lineTo(vr*.6,vr*.1);
        c.stroke();
      }
      c.restore();
      // Core: dim while armoured, blazing while it telegraphs (the weak point).
      const coreGlow=b.vulnerable?.95:.45;
      const core=c.createRadialGradient(bp.x,bp.y,1,bp.x,bp.y,16*rs);
      core.addColorStop(0,'rgba(255, 240, 200, '+coreGlow+')');
      core.addColorStop(.5,'rgba(255, 209, 102, '+(coreGlow*.6)+')');
      core.addColorStop(1,'rgba(255, 209, 102, 0)');
      c.fillStyle=core;
      c.beginPath();
      c.arc(bp.x,bp.y,16*rs,0,TAU);
      c.fill();
      c.fillStyle=b.vulnerable?'#fff6d8':'#ffd166';
      c.beginPath();
      c.arc(bp.x,bp.y,b.vulnerable?7*rs:5*rs,0,TAU);
      c.fill();
      // Health bar in 9 segments.
      const bw=72;
      const bx=bp.x-bw/2;
      const by=bp.y-vr-26;
      c.fillStyle='rgba(255,255,255,0.15)';
      rbox(c,bx,by,bw,7,3.5);
      c.fill();
      for(let h=0;h<BOSS.hp;h+=1){
        c.fillStyle=h<b.hp?'#ffd166':'rgba(255,255,255,0.12)';
        c.fillRect(bx+2+h*((bw-4)/BOSS.hp),by+1.5,(bw-4)/BOSS.hp-2,4);
      }
      c.font='800 11px '+FONT;
      c.textAlign='center';
      c.fillStyle=enraged?'#ff8a80':'#ffd166';
      c.fillText('👑 PENJAGA RELIK · FASE '+b.phase,bp.x,by-6);
      c.textAlign='left';
    }
    // Boss bolts: red glowing orbs.
    for(const sh2 of s.bossShots||[]){
      const sp=proj(s,sh2.x,sh2.y);
      const sg2=c.createRadialGradient(sp.x,sp.y,1,sp.x,sp.y,12);
      sg2.addColorStop(0,'rgba(255, 220, 220, 0.95)');
      sg2.addColorStop(.4,'rgba(255, 107, 107, 0.6)');
      sg2.addColorStop(1,'rgba(255, 107, 107, 0)');
      c.fillStyle=sg2;
      c.beginPath();
      c.arc(sp.x,sp.y,12,0,TAU);
      c.fill();
      c.fillStyle='#ff6b6b';
      c.beginPath();
      c.arc(sp.x,sp.y,4.5,0,TAU);
      c.fill();
    }

    // Scan beam: a live line from the ship to the charted world.
    if(s.scanning>=0){
      const p=s.planets[s.scanning];
      const pp=proj(s,p.x,p.y);
      const ship0=s.ship;
      const sp0=proj(s,ship0.x,ship0.y);
      c.save();
      c.strokeStyle='rgba(87, 214, 255, 1)';
      c.lineWidth=10;
      c.shadowColor='#57d6ff';
      c.shadowBlur=36;
      c.setLineDash([18,4]);
      c.lineDashOffset=-s.time*60;
      c.beginPath();
      c.moveTo(sp0.x,sp0.y);
      c.lineTo(pp.x,pp.y);
      c.stroke();
      c.restore();
    }

    // Waypoint pip.
    if(s.waypoint){
      const w=proj(s,s.waypoint.x,s.waypoint.y);
      c.strokeStyle=PALETTE.accent;
      c.lineWidth=1.5;
      c.setLineDash([5,4]);
      c.beginPath();
      c.arc(w.x,w.y,12+2*Math.sin(s.time*4),0,TAU);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.moveTo(w.x-18,w.y);
      c.lineTo(w.x-6,w.y);
      c.moveTo(w.x+6,w.y);
      c.lineTo(w.x+18,w.y);
      c.moveTo(w.x,w.y-18);
      c.lineTo(w.x,w.y-6);
      c.moveTo(w.x,w.y+6);
      c.lineTo(w.x,w.y+18);
      c.stroke();
    }

    // Engine trail: embers fading behind the ship — bigger with the forged
    // engine level: M0 1x, M1 1.5x, M2 2x, M3 2.5x.
    for(const t of s.trail||[]){
      const tp=proj(s,t.x,t.y);
      c.globalAlpha=Math.max(0,t.life/t.max)*.75;
      c.fillStyle='#ffb347';
      c.beginPath();
      c.arc(tp.x,tp.y,(1+3.5*(t.life/t.max))*(1+0.5*s.ship.craft.engine),0,TAU);
      c.fill();
    }
    c.globalAlpha=1;

    // The ship itself.
    const ship=s.ship;
    const sp=proj(s,ship.x,ship.y);
    // Speed streaks: at full tilt the void streams past.
    const spd=Math.hypot(ship.vx,ship.vy);
    if(spd>240){
      const ux=ship.vx/spd;
      const uy=ship.vy/spd;
      c.strokeStyle='rgba(180, 210, 255, 0.22)';
      c.lineWidth=1.5;
      for(let i=0;i<4;i+=1){
        const px=(i*97+s.time*300)%260-40;
        const py=(i*61)%90-45;
        const bx=sp.x-ux*px-uy*py;
        const by=sp.y-uy*px+ux*py;
        c.beginPath();
        c.moveTo(bx,by);
        c.lineTo(bx-ux*34,by-uy*34);
        c.stroke();
      }
    }
    c.save();
    c.translate(sp.x,sp.y);
    if(ship.invulnerable>0&&Math.floor(s.time*12)%2===0) c.globalAlpha=.35;
    c.rotate(ship.angle);
    // The boss frame stages the ship ~1.5x: the duel reads, not a diamond
    // floating above empty space. Render-only — hitbox, movement and the
    // laser origin are untouched (s.shipScale is set by 2-play staging).
    const sc=s.shipScale||1;
    if(sc!==1)c.scale(sc,sc);
    if(ship.thrusting){
      const eg=c.createRadialGradient(-14,0,1,-14,0,26);
      eg.addColorStop(0,'rgba(255, 179, 71, 0.5)');
      eg.addColorStop(1,'rgba(255, 179, 71, 0)');
      c.fillStyle=eg;
      c.beginPath();
      c.arc(-14,0,26,0,TAU);
      c.fill();
      const fl=12+6*Math.sin(s.time*30);
      const fg=c.createLinearGradient(-14,0,-14-fl,0);
      fg.addColorStop(0,'#ffe08a');
      fg.addColorStop(1,'rgba(255, 120, 40, 0)');
      c.fillStyle=fg;
      c.beginPath();
      c.moveTo(-13,-5);
      c.lineTo(-14-fl,0);
      c.lineTo(-13,5);
      c.closePath();
      c.fill();
    }
    c.fillStyle='#dfe8fa';
    c.beginPath();
    c.moveTo(22,0);
    c.lineTo(-12,-13);
    c.lineTo(-7,0);
    c.lineTo(-12,13);
    c.closePath();
    c.fill();
    c.fillStyle='#57d6ff';
    c.beginPath();
    c.arc(5,0,5,0,TAU);
    c.fill();
    c.strokeStyle='rgba(87, 214, 255, 0.7)';
    c.lineWidth=1.5;
    c.beginPath();
    c.moveTo(-12,-13);
    c.lineTo(-17,-8);
    c.moveTo(-12,13);
    c.lineTo(-17,8);
    c.stroke();
    c.restore();
    c.globalAlpha=1;
  }

  // Edge arrow pointing at the target world while it sits off-screen, with distance.
  function paintArrow(s){
    if(s.targetPlanet<0) return;
    const p=s.planets[s.targetPlanet];
    if(p.discovered) return;
    const pos=proj(s,p.x,p.y);
    if(pos.x>0&&pos.x<SIDE_X&&pos.y>TOP_H&&pos.y<VIEW.height-22) return;
    const cx=490;
    const cy=240;
    const ang=Math.atan2(pos.y-cy,pos.x-cx);
    const ex=Math.max(24,Math.min(SIDE_X-24,cx+Math.cos(ang)*430));
    const ey=Math.max(TOP_H+24,Math.min(VIEW.height-46,cy+Math.sin(ang)*190));
    const d=Math.max(0,Math.round(Math.hypot(s.ship.x-p.x,s.ship.y-p.y)-p.size));
    c.save();
    c.translate(ex,ey);
    c.rotate(ang);
    c.fillStyle=PALETTE.accent;
    c.beginPath();
    c.moveTo(12,0);
    c.lineTo(-8,-8);
    c.lineTo(-4,0);
    c.lineTo(-8,8);
    c.closePath();
    c.fill();
    c.restore();
    c.fillStyle=PALETTE.accent;
    c.font='700 11px '+FONT;
    c.textAlign='center';
    c.fillText(p.name.toUpperCase()+' · '+d,ex,ey+22);
    c.textAlign='left';
  }

  function paintHud(s){
    c.fillStyle='rgba(4, 8, 20, 0.82)';
    c.fillRect(0,0,VIEW.width,TOP_H);
    c.fillStyle=PALETTE.panelEdge;
    c.fillRect(0,TOP_H,VIEW.width,1);
    const ship=s.ship;
    c.textAlign='left';
    c.textBaseline='middle';
    c.fillStyle=PALETTE.accent;
    c.font='800 15px '+FONT;
    c.fillText('ASTRA CARTOGRAPHER',12,TOP_H/2+1);
    c.fillStyle=PALETTE.muted;
    c.font='10px '+FONT;
    c.fillText('SISTEM '+(s.systemName||'SERUNI'),12,TOP_H-8);

    let hx=210;
    function cap(text,w){
      c.fillStyle=PALETTE.muted;
      c.font='700 10px '+FONT;
      c.fillText(text,hx,11);
      hx+=w;
    }
    function val(text){
      c.fillStyle=PALETTE.text;
      c.font='700 14px '+FONT;
      c.fillText(text,hx,26);
    }
    // Fuel bar.
    cap('BAHAN BAKAR',118);
    meter(c,hx,15,84,9,ship.fuel/ship.fuelMax,ship.fuel<=25?PALETTE.red:PALETTE.accent);
    c.fillStyle=ship.fuel<=25?PALETTE.red:PALETTE.text;
    c.font='700 12px '+FONT;
    c.fillText(''+Math.ceil(ship.fuel),hx+90,20);
    hx+=128;
    // Hull bar.
    cap('LAMBUNG',92);
    meter(c,hx,15,70,9,ship.hull/ship.hullMax,ship.hull<=30?PALETTE.red:PALETTE.green);
    c.fillStyle=PALETTE.text;
    c.font='700 12px '+FONT;
    c.fillText(''+Math.max(0,Math.ceil(ship.hull)),hx+76,20);
    hx+=108;
    // Ore count.
    cap('BIJIH',64);
    val('⛏ '+ship.ore);
    hx+=64;
    // Data count — folded in the boss frame (s.dataCollapsed): the boss
    // frame's story is HP/fuel/ore/score, DATA adds nothing there.
    if(!s.dataCollapsed){
      cap('DATA',56);
      val('◈ '+ship.data);
      hx+=56;
    }
    // Chart progress across both systems.
    const found=s.planets.filter((p)=>p.discovered).length
      +(s.planetsOther||[]).filter((p)=>p.discovered).length;
    cap('PETA',52);
    val(found+'/10');
    hx+=56;
    // Clock and score.
    c.fillStyle=PALETTE.muted;
    c.font='700 10px '+FONT;
    c.fillText(s.speedrun?'SPEEDRUN':'WAKTU',hx,11);
    c.fillStyle=PALETTE.text;
    c.font='700 13px '+FONT;
    c.fillText(clock(s.time),hx,26);
    hx+=62;
    c.fillStyle=PALETTE.muted;
    c.font='700 10px '+FONT;
    c.fillText('SKOR',hx,11);
    c.fillStyle=PALETTE.gold;
    c.font='700 14px '+FONT;
    const shown=s.over||s.won?s.score:Math.floor(s.ship.data*10+s.ship.ore*5);
    c.fillText(''+shown,hx,26);
    // Salvage-craft levels, always visible: M engine, L laser, H hull.
    c.fillStyle=PALETTE.gold;
    c.font='700 11px '+FONT;
    c.fillText('M'+s.ship.craft.engine+'·L'+s.ship.craft.laser+'·H'+s.ship.craft.hull,hx+40,26);
    // Owned upgrades: four pips, gold once bought.
    const owned=['tank','shield','laser','scanner'].filter((id)=>s.ship.upgrades[id]).length;
    hx+=98;
    c.fillStyle=PALETTE.muted;
    c.font='700 10px '+FONT;
    c.fillText('UPG',hx,11);
    for(let i=0;i<4;i+=1){
      c.fillStyle=i<owned?PALETTE.gold:'rgba(255,255,255,0.18)';
      c.beginPath();
      c.arc(hx+8+i*13,24,4.5,0,TAU);
      c.fill();
    }
    // Difficulty tag.
    const diffLabel={easy:'MUDAH',normal:'NORMAL',hard:'SULIT'}[s.difficulty]||'NORMAL';
    c.fillStyle=s.difficulty==='hard'?PALETTE.red:s.difficulty==='easy'?PALETTE.green:PALETTE.muted;
    c.font='800 10px '+FONT;
    c.fillText(diffLabel,hx+62,20);
  }

  // Split a string into at most maxLines rows; answers how many rows it painted.
  function flow(text,x,y,maxW,lh,maxLines){
    maxLines=maxLines||99;
    const words=text.split(' ');
    let line='';
    let yy=y;
    let lines=1;
    for(const w of words){
      const test=line?line+' '+w:w;
      if(c.measureText(test).width>maxW&&line){
        c.fillText(line,x,yy);
        line=w;
        yy+=lh;
        lines+=1;
        if(lines>=maxLines){
          // Last row: cut the rest short with an ellipsis.
          let tail=line;
          while(tail.length>1&&c.measureText(tail+'…').width>maxW) tail=tail.slice(0,-1);
          c.fillText(tail+'…',x,yy);
          return lines;
        }
      }else line=test;
    }
    c.fillText(line,x,yy);
    return lines;
  }

  function paintSide(s,ui){
    ui=ui||{};
    c.fillStyle=PALETTE.panel;
    c.fillRect(SIDE_X,TOP_H+1,VIEW.width-SIDE_X,VIEW.height-TOP_H-1);
    c.fillStyle=PALETTE.panelEdge;
    c.fillRect(SIDE_X,TOP_H+1,1,VIEW.height-TOP_H-1);
    const qx=SIDE_X+12;
    const qw=VIEW.width-SIDE_X-24;
    c.textAlign='left';
    c.textBaseline='alphabetic';

    // The objective.
    c.fillStyle=PALETTE.gold;
    c.font='800 11px '+FONT;
    c.fillText(ui.daily?'✦ TANTANGAN HARIAN':'✦ MISI',qx,TOP_H+20);
    const found=s.planets.filter((p)=>p.discovered).length
      +(s.planetsOther||[]).filter((p)=>p.discovered).length;
    c.fillStyle=PALETTE.text;
    c.font='12px '+FONT;
    const goal=s.won
      ?'Peta bintang lengkap!'
      :ui.daily
        ?'Tantangan harian — '+found+'/'+ui.daily.planets+' dunia · '+s.ship.ore+'/'+ui.daily.ore+' bijih.'
        :found===0
          ?'Terbang ke planet, tekan E untuk memindai.'
          :'Petakan '+(10-found)+' dunia lagi untuk melengkapi peta.';
    flow(goal,qx,TOP_H+38,qw,15);
    let yy=TOP_H+62;
    // Salvage crafting: the forge panel, open with U — three leveled tracks.
    if(s.craftOpen&&!s.won&&!s.over){
      yy+=8;
      c.fillStyle='rgba(255, 200, 87, 0.16)';
      c.fillRect(qx,yy,qw,100);
      c.fillStyle=PALETTE.gold;
      c.font='800 11px '+FONT;
      c.fillText('⚙ BENGKEL SALVAGE — tekan 5/6/7',qx+8,yy+16);
      c.font='11px '+FONT;
      let cy=yy+34;
      for(const t of CRAFT_TRACKS){
        const lvl=s.ship.craft[t.id]||0;
        const cost=lvl>=3?null:t.costs[lvl];
        const afford=cost!==null&&s.ship.ore>=cost;
        c.fillStyle=cost===null?PALETTE.green:afford?PALETTE.text:PALETTE.muted;
        c.fillText('['+t.key+'] '+t.name+' '+'●'.repeat(lvl)+'○'.repeat(3-lvl)+' — '+(cost===null?'MAKS ✓':cost+' bijih'),qx+8,cy);
        cy+=15;
      }
      c.fillStyle=PALETTE.muted;
      c.fillText('Bijih: '+s.ship.ore+' · U untuk menutup',qx+8,cy+2);
      yy+=110;
    }
    // Target details.
    if(s.targetPlanet>=0&&!s.planets[s.targetPlanet].discovered){
      const p=s.planets[s.targetPlanet];
      const d=Math.max(0,Math.round(Math.hypot(s.ship.x-p.x,s.ship.y-p.y)-p.size));
      c.fillStyle=PALETTE.accent;
      c.font='800 11px '+FONT;
      c.fillText('◎ TARGET',qx,yy);
      yy+=16;
      c.fillStyle=PALETTE.text;
      c.font='700 13px '+FONT;
      c.fillText(p.name+' — '+p.resource,qx,yy);
      yy+=16;
      c.fillStyle=PALETTE.muted;
      c.font='11px '+FONT;
      c.fillText('Jarak '+d+' · dalam jangkauan: '+(d<SHIP.scanRange?'YA — tekan E':'mendekat…'),qx,yy);
      yy+=8;
    }
    if(s.scanning>=0){
      yy+=14;
      c.fillStyle=PALETTE.accent;
      c.font='700 11px '+FONT;
      c.fillText('MEMINDAI…',qx,yy);
      yy+=8;
      meter(c,qx,yy,qw,8,s.planets[s.scanning].scanProgress,PALETTE.accent);
      yy+=14;
    }

    // The active anomaly side mission.
    if(s.anomaly&&!s.won&&!s.over){
      const an=s.anomaly;
      const ad=Math.max(0,Math.round(Math.hypot(s.ship.x-an.x,s.ship.y-an.y)));
      yy+=12;
      c.fillStyle='#c084fc';
      c.font='800 11px '+FONT;
      c.fillText('◈ ANOMALI',qx,yy);
      yy+=16;
      c.fillStyle=PALETTE.text;
      c.font='700 12px '+FONT;
      c.fillText(an.name+' — jarak '+ad,qx,yy);
      yy+=15;
      c.fillStyle=PALETTE.muted;
      c.font='11px '+FONT;
      const hintLines=flow(an.hint,qx,yy,qw,13,2);
      yy+=hintLines*13;
      if(an.kind==='signal'&&an.progress>0){
        yy+=4;
        meter(c,qx,yy,qw,8,an.progress,'#c084fc');
        yy+=8;
      }
      yy+=4;
    }

    // Chained arc in progress: which of the three steps runs now.
    if(s.chainActive&&s.anomaly&&s.anomaly.chain){
      yy+=12;
      c.fillStyle='#ffd97a';
      c.font='800 11px '+FONT;
      c.fillText('⛓ RANTAI '+(s.anomaly.chainStep+1)+'/3',qx,yy);
      yy+=15;
      c.fillStyle=PALETTE.text;
      c.font='11px '+FONT;
      const cl=flow('Langkah '+(s.anomaly.chainStep+1)+' dari 3 — selesaikan untuk bonus akhir.',qx,yy,qw,13,2);
      yy+=cl*13;
      yy+=4;
    }

    // Gate hint once Seruni is fully mapped.
    if(s.system==='seruni'&&s.planets.every((p)=>p.discovered)&&!s.won){
      yy+=12;
      c.fillStyle='#57d6ff';
      c.font='800 11px '+FONT;
      c.fillText('✦ GERBANG WARP',qx,yy);
      yy+=15;
      c.fillStyle=PALETTE.text;
      c.font='11px '+FONT;
      const gl=flow('Seruni lengkap! Terbang ke gerbang di timur laut untuk ke Sistem Kala.',qx,yy,qw,13,2);
      yy+=gl*13;
      yy+=4;
    }

    // Station workshop: buy upgrades with ore while docked (keys 1-4).
    if(s.docked&&!s.won&&!s.over){
      yy+=12;
      c.fillStyle=PALETTE.gold;
      c.font='800 11px '+FONT;
      c.fillText('⚙ BENGKEL STASIUN — tekan 1-4',qx,yy);
      yy+=6;
      c.fillStyle=PALETTE.panelEdge;
      c.fillRect(qx,yy,qw,1);
      yy+=15;
      c.font='11px '+FONT;
      for(const u of UPGRADES){
        const owned=s.ship.upgrades[u.id];
        const afford=s.ship.ore>=u.cost;
        c.fillStyle=owned?PALETTE.green:afford?PALETTE.text:PALETTE.muted;
        c.fillText('['+u.key+'] '+u.name+' — '+(owned?'✓ TERPASANG':u.cost+' bijih'),qx,yy);
        yy+=15;
      }
      yy+=2;
    }

    // The discovery log — folded in the boss frame (s.logCollapsed), so the
    // workshop and mission have breathing room while fighting.
    if(!s.logCollapsed){
    yy+=12;
    c.fillStyle=PALETTE.gold;
    c.font='800 11px '+FONT;
    c.fillText('▤ LOG PENEMUAN',qx,yy);
    yy+=6;
    c.fillStyle=PALETTE.panelEdge;
    c.fillRect(qx,yy,qw,1);
    yy+=16;
    const entries=s.log.slice(-6);
    c.font='11px '+FONT;
    for(const e of entries){
      c.fillStyle=PALETTE.muted;
      c.fillText(clock(e.t),qx,yy);
      c.fillStyle=PALETTE.log;
      const lines=flow(e.text,qx+34,yy,qw-34,13,2);
      yy+=4+lines*13;
      if(yy>VIEW.height-178) break;
    }
    }

    // The minimap — folded in the boss frame (s.mapCollapsed), like the log.
    if(!s.mapCollapsed){
    const my=VIEW.height-158;
    c.fillStyle=PALETTE.gold;
    c.font='800 11px '+FONT;
    c.fillText('⌖ PETA SISTEM',qx,my);
    const mw=qw;
    const mh=118;
    const mx=qx;
    const myy=my+8;
    c.fillStyle='rgba(255,255,255,0.05)';
    rbox(c,mx,myy,mw,mh,6);
    c.fill();
    c.strokeStyle=PALETTE.panelEdge;
    c.stroke();
    const sx=mw/WORLD.width;
    const sy=mh/WORLD.height;
    c.fillStyle='#ffc857';
    c.beginPath();
    c.arc(mx+SUN.x*sx,myy+SUN.y*sy,4,0,TAU);
    c.fill();
    for(const p of s.planets){
      c.fillStyle=p.discovered?PALETTE.green:'#8b93a3';
      c.beginPath();
      c.arc(mx+p.x*sx,myy+p.y*sy,p.discovered?4:3,0,TAU);
      c.fill();
    }
    if(s.system==='seruni'){
      c.fillStyle='#57d6ff';
      c.fillRect(mx+s.station.x*sx-2,myy+s.station.y*sy-2,4,4);
    }
    // Gate dot on the minimap.
    c.strokeStyle='#57d6ff';
    c.beginPath();
    c.arc(mx+s.gate.x*sx,myy+s.gate.y*sy,4,0,TAU);
    c.stroke();
    if(s.anomaly){
      c.fillStyle='#c084fc';
      c.save();
      c.translate(mx+s.anomaly.x*sx,myy+s.anomaly.y*sy);
      c.rotate(Math.PI/4);
      c.fillRect(-3,-3,6,6);
      c.restore();
    }
    c.fillStyle='#ffffff';
    c.beginPath();
    c.arc(mx+s.ship.x*sx,myy+s.ship.y*sy,3.5,0,TAU);
    c.fill();
    c.strokeStyle='rgba(255,255,255,0.8)';
    c.beginPath();
    c.arc(mx+s.ship.x*sx,myy+s.ship.y*sy,6,0,TAU);
    c.stroke();
    // Camera box on the minimap.
    c.strokeStyle='rgba(87, 214, 255, 0.5)';
    c.strokeRect(mx+s.camera.x*sx,myy+s.camera.y*sy,SIDE_X*sx,VIEW.height*sy);
    }
  }

  function paintKeys(s){
    // The bottom hint bar — folded in the boss frame (s.hintCollapsed), so
    // the fight frame loses one more dense strip; the controls live on 1-start.
    if(!s.hintCollapsed){
    c.fillStyle='rgba(4, 8, 20, 0.66)';
    c.fillRect(0,VIEW.height-22,SIDE_X,22);
    c.fillStyle=PALETTE.muted;
    c.font='11px '+FONT;
    c.textAlign='left';
    c.textBaseline='middle';
    c.fillText('WASD / Panah — terbang   ·   Klik — autopilot ke titik   ·   E — pindai planet   ·   Spasi / tahan klik — laser tambang   ·   1–4 — bengkel stasiun   ·   U — Bengkel Salvage   ·   P — jeda   ·   M — suara',12,VIEW.height-11);
    c.textBaseline='alphabetic';
    }
    if(s.ship.fuel<=25&&!s.over&&!s.won){
      c.fillStyle=PALETTE.red;
      c.font='700 12px '+FONT;
      c.textAlign='center';
      c.fillText('⚠ BAHAN BAKAR MENIPIS — MERAPAT KE STASIUN SURYA',490,TOP_H+22);
      c.textAlign='left';
    }
  }

  // Opening guide: a centred card above the play field, closed by Space or a click.
  function paintGuide(){
    c.fillStyle='rgba(3, 5, 14, 0.78)';
    c.fillRect(0,0,VIEW.width,VIEW.height);
    const bw=680;
    const bh=340;
    const bx=(VIEW.width-bw)/2;
    const by=64;
    c.fillStyle=PALETTE.panel;
    rbox(c,bx,by,bw,bh,12);
    c.fill();
    c.strokeStyle=PALETTE.gold;
    c.lineWidth=2;
    c.stroke();
    c.textAlign='center';
    c.fillStyle=PALETTE.gold;
    c.font='800 22px '+FONT;
    c.fillText('✦ PANDUAN AWAL — SS LONTARA',VIEW.width/2,by+40);
    c.fillStyle=PALETTE.text;
    c.font='14px '+FONT;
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
    let y=by+74;
    for(const line of lines){
      c.fillText(line,VIEW.width/2,y);
      y+=26;
    }
    c.fillStyle=PALETTE.accent;
    c.font='800 16px '+FONT;
    c.fillText('— TEKAN SPASI / KLIK UNTUK MULAI —',VIEW.width/2,by+bh-28);
    c.textAlign='left';
  }

  function veil(title,lines,accent){
    c.fillStyle='rgba(3,5,14,.3)';
    c.fillRect(0,0,VIEW.width,VIEW.height);
    c.textAlign='center';
    c.fillStyle=accent;
    c.font='800 44px '+FONT;
    c.fillText(title,VIEW.width/2,168);
    c.fillStyle=PALETTE.text;
    c.font='15px '+FONT;
    let y=206;
    for(const line of lines){
      c.fillText(line,VIEW.width/2,y);
      y+=24;
    }
  }

  // The codex: found lore in two columns, missing entries shown as ???.
  function paintCodex(s){
    c.fillStyle='rgba(3, 5, 14, 0.82)';
    c.fillRect(0,0,VIEW.width,VIEW.height);
    const bw=900;
    const bh=440;
    const bx=(VIEW.width-bw)/2;
    const by=20;
    c.fillStyle=PALETTE.panel;
    rbox(c,bx,by,bw,bh,12);
    c.fill();
    c.strokeStyle=PALETTE.gold;
    c.lineWidth=2;
    c.stroke();
    c.textAlign='center';
    c.fillStyle=PALETTE.gold;
    c.font='800 22px '+FONT;
    c.fillText('📖 CODEX — CATATAN PENJELAJAH',VIEW.width/2,by+36);
    c.fillStyle=PALETTE.muted;
    c.font='12px '+FONT;
    const unlocked=CODEX.filter((e)=>s.codex&&s.codex[e.id]).length;
    c.fillText(unlocked+'/'+CODEX.length+' entri ditemukan — petakan dunia, tangkap komet, dan kalahkan Penjaga Relik untuk melengkapinya.',VIEW.width/2,by+58);
    c.textAlign='left';
    const colW=(bw-72)/2;
    const leftX=bx+24;
    const rightX=bx+24+colW+24;
    CODEX.forEach((entry,i)=>{
      const col=i<7?0:1;
      const row=i<7?i:i-7;
      const x=col===0?leftX:rightX;
      const y=by+82+row*46;
      const isOpen=s.codex&&s.codex[entry.id];
      c.fillStyle=isOpen?PALETTE.gold:PALETTE.muted;
      c.font='800 12px '+FONT;
      c.fillText(isOpen?entry.title:'??? — belum ditemukan',x,y);
      c.fillStyle=isOpen?PALETTE.log:'rgba(147, 163, 196, 0.6)';
      c.font='11px '+FONT;
      flow(isOpen?entry.text:'Teruslah menjelajah — entri ini menanti ditemukan.',x,y+15,colW,13,2);
    });
    c.textAlign='center';
    c.fillStyle=PALETTE.accent;
    c.font='800 14px '+FONT;
    c.fillText('— K / ESC / KLIK UNTUK MENUTUP —',VIEW.width/2,by+bh-16);
    c.textAlign='left';
  }

  function paint(screen,s,best,ui){
    ui=ui||{};
    c.clearRect(0,0,VIEW.width,VIEW.height);
    paintSky(s);
    if(ui.codexOpen){
      // The codex opens over the world behind it, from title or play.
      paintWorld(s);
      paintCodex(s);
      return;
    }
    if(screen===SCREEN_TITLE){
      paintWorld(s);
      // Dim the world slightly so the title reads.
      c.fillStyle='rgba(3, 5, 14, 0.45)';
      c.fillRect(0,0,VIEW.width,VIEW.height);
      c.textAlign='center';
      c.fillStyle=PALETTE.accent;
      c.font='800 52px '+FONT;
      c.fillText('ASTRA',VIEW.width/2,118);
      c.fillStyle='#ffffff';
      c.fillText('CARTOGRAPHER',VIEW.width/2,168);
      c.fillStyle=PALETTE.gold;
      c.font='600 16px '+FONT;
      c.fillText('Petakan kesepuluh dunia Seruni dan Kala — sebelum bahan bakarmu habis.',VIEW.width/2,200);
      c.fillStyle=PALETTE.text;
      c.font='14px '+FONT;
      // Hint + daily lines sit right of the sun (disc ends x≈490 at these rows), centred at 880 — no text on the planet.
      c.fillText('WASD / Panah — terbang      Klik — autopilot      E — pindai planet      Spasi — laser tambang',880,246);
      c.fillStyle=PALETTE.muted;
      c.font='13px '+FONT;
      c.fillText('Tambang asteroid untuk bijih, lalu tempa di Bengkel Salvage [U]. Merapat ke Stasiun Surya untuk mengisi bahan bakar.',880,268);
      c.fillStyle=PALETTE.gold;
      c.font='700 14px '+FONT;
      c.fillText('✦ Baru: Tantangan Harian [T] — satu misi baru setiap hari, target dan skor terbaiknya tersimpan!',880,292);
      // Difficulty picker: keys 1-3, saved choice highlighted.
      const diffId=ui.difficulty||'normal';
      c.font='700 14px '+FONT;
      c.fillStyle=PALETTE.muted;
      const diffLabel='KESULITAN: ';
      const diffW=c.measureText(diffLabel).width;
      let dx=VIEW.width/2-90;
      c.fillText(diffLabel,dx,322);
      dx+=diffW+6;
      DIFFICULTY_ORDER.forEach((id,i)=>{
        const label='['+(i+1)+'] '+(id==='easy'?'MUDAH':id==='hard'?'SULIT':'NORMAL');
        const w=c.measureText(label).width;
        c.fillStyle=id===diffId?PALETTE.gold:PALETTE.muted;
        c.fillText(label,dx,322);
        dx+=w+24;
      });
      const srLabel='[R] SPEEDRUN: '+(ui.speedrun?'ON':'OFF');
      c.fillStyle=ui.speedrun?PALETTE.gold:PALETTE.muted;
      c.fillText(srLabel,dx+8,322);
      // Continue button, when a checkpoint is saved.
      const save=ui.save||null;
      const launchY=save?404:372;
      if(save){
        c.fillStyle='rgba(87, 214, 255, 0.12)';
        rbox(c,TITLE_CONTINUE.x,TITLE_CONTINUE.y,TITLE_CONTINUE.w,TITLE_CONTINUE.h,8);
        c.fill();
        c.strokeStyle=PALETTE.accent;
        c.lineWidth=1.5;
        c.stroke();
        c.fillStyle=PALETTE.accent;
        c.font='700 14px '+FONT;
        const found=(save.seruni||[]).filter(Boolean).length+(save.kala||[]).filter(Boolean).length;
        c.fillText('▶ LANJUTKAN [C] — '+found+'/10 dunia · Sistem '+(save.system==='kala'?'KALA':'SERUNI'),VIEW.width/2,TITLE_CONTINUE.y+22);
      }
      c.fillStyle=PALETTE.accent;
      c.font='800 18px '+FONT;
      c.fillText('— TEKAN SPASI / KLIK UNTUK MELUNCUR —',VIEW.width/2,launchY);
      if(best>0){
        c.fillStyle=PALETTE.gold;
        c.font='700 14px '+FONT;
        c.fillText('Skor terbaik: '+best,VIEW.width/2,launchY+28);
      }
      if(ui.today){
        const bestTxt=ui.todayBest>0?'terbaik '+ui.todayBest:'belum ada skor hari ini';
        const streakTxt=ui.todayStreak>0?' · streak '+ui.todayStreak+' hari':'';
        c.fillStyle=PALETTE.gold;
        c.font='700 13px '+FONT;
        c.fillText('[T] TANTANGAN HARIAN — '+ui.today.label+': '+ui.today.planets+' dunia, '+ui.today.ore+' bijih · '+bestTxt+streakTxt+' · hari baru '+(ui.dailyClock||''),VIEW.width/2,460);
      }
      c.textAlign='left';
      return;
    }
    paintWorld(s);
    paintArrow(s);
    paintHud(s);
    paintSide(s,ui);
    paintKeys(s);
    if(screen===SCREEN_PLAY&&s.guide) paintGuide();
    if(screen===SCREEN_PAUSED){
      veil('JEDA',['Permainan dijeda.','Tekan P atau Spasi untuk melanjutkan.'],PALETTE.accent);
    }else if(screen===SCREEN_OVER){
      const cause=s.cause==='fuel'
        ?'Bahan bakar habis — kapal terdampar di kehampaan.'
        :s.cause==='sun'
          ?'Kapal terbakar oleh korona Seruni.'
          :s.cause==='drone'
            ?'Kapal ditembak jatuh oleh bajak laut.'
            :s.cause==='boss'
              ?'Kapal dihancurkan oleh Penjaga Relik.'
              :'Lambung hancur — kapal karam di sabuk asteroid.';
      const charted=s.planets.filter((p)=>p.discovered).length
        +(s.planetsOther||[]).filter((p)=>p.discovered).length;
      const overLines=[cause,'Dunia terpetakan: '+charted+'/10   ·   Skor: '+s.score+'   ·   Terbaik: '+best];
      if(ui.daily) overLines.push('Tantangan harian: '+charted+'/'+ui.daily.planets+' dunia · '+s.ship.ore+'/'+ui.daily.ore+' bijih — target belum tercapai.');
      const again='Tekan Spasi / klik untuk mencoba lagi.';
      overLines.push(again);
      veil('MISI GAGAL',overLines,PALETTE.red);
    }else if(screen===SCREEN_WIN){
      const first=ui.daily
        ?'Tantangan harian '+ui.daily.label+' selesai — target tercapai!'
        :'Kesepuluh dunia Seruni dan Kala terpetakan. Kamu Kartografer Bintang sejati.';
      const lines=[
        first,
        'Skor: '+s.score+'   ·   Bijih: '+s.ship.ore+'   ·   Waktu: '+clock(s.time)+'   ·   Terbaik: '+best,
      ];
      if(ui.daily){
        lines.push('Bonus harian +'+ui.daily.bonus+' skor · terbaik hari ini: '+ui.dailyBest+' · streak '+ui.todayStreak+' hari.');
      }
      if(s.bossDefeated){
        const bossLine='👑 Penjaga Relik tumbang — cincin Kala menyerahkan rahasia terakhirnya. Inilah akhir yang sejati.';
        lines.push(bossLine);
      }
      if(s.speedrun){
        const par=SPEEDRUN.parTotal;
        const under=s.time<=par;
        const delta=clock(Math.abs(Math.floor(s.time)-par));
        lines.push('SPEEDRUN: '+clock(s.time)+' vs par '+clock(par)+' — '+(under?'di bawah par '+delta+'!':'di atas par '+delta+'.'));
        if(s.seruniTime!==null) lines.push('Parsial Seruni: '+clock(s.seruniTime)+' vs par '+clock(SPEEDRUN.parSeruni));
        if(ui.bestSpeedrun!=null) lines.push('Waktu speedrun terbaik ('+s.difficulty+'): '+clock(ui.bestSpeedrun));
      }
      const again='Tekan Spasi / klik untuk menjelajah lagi.';
      lines.push(again);
      veil(ui.daily?'TANTANGAN HARIAN SELESAI!':'PETA BINTANG LENGKAP!',lines,PALETTE.gold);
    }
    // Warp flash: a white-cyan bloom that fades out after the gate.
    if(s.warpFlash>0){
      const a=Math.min(.45,s.warpFlash*.6);
      const flash=c.createRadialGradient(VIEW.width/2,VIEW.height/2,40,VIEW.width/2,VIEW.height/2,760);
      flash.addColorStop(0,'rgba(255, 255, 255, '+a+')');
      flash.addColorStop(.5,'rgba(87, 214, 255, '+(a*.6)+')');
      flash.addColorStop(1,'rgba(87, 214, 255, 0)');
      c.fillStyle=flash;
      c.fillRect(0,0,VIEW.width,VIEW.height);
    }
    c.textAlign='left';
  }

  return {draw: paint};
}
