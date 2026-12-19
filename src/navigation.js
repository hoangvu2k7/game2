import {clamp,roadPoint,heading,LENGTH,STAGE,CHUNK} from './route.js'

const TAU=Math.PI*2
const gold='#ffc353'
const rgb=(r,g,b,a)=>'rgba('+[r,g,b,a].join(',')+')'

// Cache the full route ribbon in world coordinates. Only the leading
// segment, waypoint and traffic dots move relative to it on each update.
function routeRibbon(lo,hi){
  const path=new Path2D()
  for(let t=lo;t<hi;t+=5){
    const p=roadPoint(t)
    path.lineTo(p.x,p.z)
  }
  const end=roadPoint(hi)
  path.lineTo(end.x,end.z)
  return path
}
function arrow(c){
  c.beginPath()
  c.moveTo(0,-12.9);c.lineTo(9.01,10.64);c.lineTo(0,6.42);c.lineTo(-9.01,10.64);c.closePath()
  c.lineWidth=3.64;c.strokeStyle='#10171cbb';c.stroke()
  c.fillStyle='#fffcf6';c.fill()
  c.beginPath();c.moveTo(0,-11.6);c.lineTo(8.3,9.52);c.lineTo(0,5.85);c.closePath()
  c.fillStyle='#b9ccdb';c.fill()
}
// Build and cache the full 24 km route geometry for the overview map.
let fullCache=null
function getFullRoute(){
  if(fullCache)return fullCache
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  const pts=[]
  for(let t=0;t<=LENGTH;t+=40){
    const p=roadPoint(t)
    pts.push(p.x,p.z)
    if(p.x<minX)minX=p.x;if(p.x>maxX)maxX=p.x
    if(p.z<minZ)minZ=p.z;if(p.z>maxZ)maxZ=p.z
  }
  const path=new Path2D()
  for(let i=0;i<pts.length;i+=2){
    if(i===0)path.moveTo(pts[i],pts[i+1])
    else path.lineTo(pts[i],pts[i+1])
  }
  const span=Math.max(maxX-minX,maxZ-minZ)||1
  const scale=154/span
  const cx=(minX+maxX)*0.5,cz=(minZ+maxZ)*0.5
  fullCache={path,scale,cx,cz}
  return fullCache
}

function drawBadge(c,x,y,r,fill,stroke,label,textColor='#0b1518'){
  c.beginPath();c.arc(x,y,r,0,TAU)
  c.fillStyle=fill;c.strokeStyle=stroke;c.lineWidth=1.45;c.fill();c.stroke()
  if(label){
    c.fillStyle=textColor
    c.font='700 '+(label.length>1?'6.6':'7.6')+'px "Segoe UI",Arial,sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(label,x,y+0.4)
  }
}

function drawFullCourse(c,s,lens,bezel){
  const f=getFullRoute()
  const mapX=x=>100+(x-f.cx)*f.scale
  const mapY=z=>100+(z-f.cz)*f.scale
  c.clearRect(0,0,200,200)
  c.save()
  c.beginPath();c.arc(100,100,95.2,0,TAU);c.clip()
  c.fillStyle=lens;c.fillRect(0,0,200,200)
  // Full winding road silhouette
  c.save()
  c.translate(100,100);c.scale(f.scale,f.scale);c.translate(-f.cx,-f.cz)
  c.strokeStyle='#11191ee0';c.lineWidth=6.2/f.scale;c.stroke(f.path)
  c.strokeStyle='#cfd8de88';c.lineWidth=3.4/f.scale;c.stroke(f.path)
  c.restore()
  // Completed progress highlight
  c.beginPath()
  for(let t=0;t<=s.d;t+=80){
    const p=roadPoint(t)
    if(t===0)c.moveTo(mapX(p.x),mapY(p.z))
    else c.lineTo(mapX(p.x),mapY(p.z))
  }
  const me=roadPoint(s.d,s.l)
  c.lineTo(mapX(me.x),mapY(me.z))
  c.strokeStyle=gold;c.lineWidth=3.1;c.stroke()
  // Start & finish markers
  const st=roadPoint(0),fin=roadPoint(LENGTH)
  c.fillStyle='#ffffff';c.beginPath();c.arc(mapX(st.x),mapY(st.z),3.5,0,TAU);c.fill()
  c.save();c.translate(mapX(fin.x),mapY(fin.z));c.rotate(Math.PI/4)
  c.fillStyle='#11191e';c.fillRect(-5.2,-5.2,10.4,10.4)
  c.fillStyle='#ffffff';c.fillRect(-3.6,-3.6,7.2,7.2)
  c.restore()
  // All race opponents across the entire 24 km
  if(s.competing&&s.race?.order){
    for(const row of s.race.order){
      if(row.player)continue
      const od=clamp(row.finishTime==null?(row.car?.d??row.d):LENGTH,0,LENGTH)
      const p=roadPoint(od,row.car?.l??0)
      drawBadge(c,mapX(p.x),mapY(p.z),6.2,row.car?.wrecked?'#ff643e':'#59efe4','#0f1c20',String(row.place))
    }
  }else if(s.pair?.peer?.active){
    const p=roadPoint(clamp(s.pair.peer.d,0,LENGTH),s.pair.peer.l??0)
    drawBadge(c,mapX(p.x),mapY(p.z),6.8,'#71f1ee','#0f1c20','P2')
  }
  // Player marker
  drawBadge(c,mapX(me.x),mapY(me.z),6.9,gold,'#11191e',s.competing&&s.race?String(s.race.place):'★','#10171c')
  c.restore()
  c.beginPath();c.arc(100,100,95.46,0,TAU)
  c.lineWidth=1.15;c.strokeStyle=bezel;c.stroke()
  // Header badge
  c.fillStyle='#131b20e6'
  c.fillRect(62,10,76,17)
  c.strokeStyle='#ffc35388';c.lineWidth=.9;c.strokeRect(62,10,76,17)
  c.fillStyle='#ffdf86';c.font='700 8.5px "Segoe UI",Arial,sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText('TOÀN TUYẾN',100,18.8)
}

export function compass(canvas,chart){
  const c=canvas.getContext('2d')
  const res=canvas.width/200
  c.setTransform(res,0,0,res,0,0)
  c.lineCap=c.lineJoin='round'
  const lens=c.createLinearGradient(46,8,138,196)
  lens.addColorStop(0,rgb(17,25,30,.58));lens.addColorStop(.544,rgb(17,24,28,.52));lens.addColorStop(1,rgb(9,15,19,.74))
  const bezel=c.createLinearGradient(22,0,153,196)
  bezel.addColorStop(0,'#fffdf4cb');bezel.addColorStop(.43,'#fffefa5d');bezel.addColorStop(1,'#e1e9ed48')
  let index,track
  return (s,k,fullMap=false)=>{
    if(fullMap){
      drawFullCourse(c,s,lens,bezel)
      return
    }
    const d=s.d,pos=roadPoint(d,s.l),a=heading(d)+s.camYaw*.42
    const scale=.374-.093*clamp(Math.abs(s.vel)/66,0,1)
    const rc=Math.cos(a),rs=Math.sin(a)
    const tile=Math.floor(d/CHUNK)
    if(tile!==index){
      index=tile
      track=routeRibbon(tile*CHUNK-478,Math.min(LENGTH,(tile+1)*CHUNK+772))
    }
    const projection=(at,l=0)=>{
      const p=roadPoint(at,l)
      const x=p.x-pos.x,z=p.z-pos.z
      return [(x*rc+z*rs)*scale,(z*rc-x*rs)*scale]
    }
    c.clearRect(0,0,200,200)
    c.save()
    c.beginPath();c.arc(100,100,95.2,0,TAU);c.clip()
    c.fillStyle=lens;c.fillRect(0,0,200,200)
    c.translate(100,125)
    chart.paint(c,d,pos,a,scale)
    c.save()
    c.rotate(-a);c.scale(scale,scale);c.translate(-pos.x,-pos.z)
    c.strokeStyle='#11191ed6';c.lineWidth=7.6/scale;c.stroke(track)
    c.strokeStyle='#e7e8e2b6';c.lineWidth=4.88/scale;c.stroke(track)
    c.restore()
    c.beginPath()
    for(let i=0;i<111;i++){
      const t=d+i*5
      if(t>=LENGTH)break
      const [x,y]=projection(t)
      c.lineTo(x,y)
      if(y< -135)break
    }
    if(LENGTH-d<558)c.lineTo(...projection(LENGTH))
    c.lineWidth=4.73;c.strokeStyle=gold;c.stroke()
    c.lineWidth=1.98;c.strokeStyle='#ffdf86';c.stroke()
    // Build place lookup for race opponents
    const placeMap=s.competing&&s.race?.order?new Map():null
    if(placeMap)for(const row of s.race.order)if(row.car)placeMap.set(row.car,row.place)
    // Nearby cars
    for(const t of s.nearby){
      if(!t.active||Math.abs(t.d-d)>564)continue
      const [x,y]=projection(t.d,t.l)
      if(t.remote){
        drawBadge(c,x,y,6.2,t.wrecked?'#ff643e':'#71f1ee','#0e1b20','P2')
      }else if(s.competing&&placeMap){
        const rank=placeMap.get(t)
        drawBadge(c,x,y,5.6,t.wrecked?'#ff643e':'#6cf2e4','#0e1b20',rank?String(rank):'')
      }else{
        c.beginPath();c.arc(x,y,2.33,0,TAU)
        c.fillStyle=t.wrecked?'#ff643e':t.sign<0?'#eadfc5':'#fafafa'
        c.strokeStyle='#12191bec';c.lineWidth=1.37;c.stroke();c.fill()
      }
    }
    // Off-radar edge indicators for distant race opponents / private drive partner
    if(s.competing&&s.race?.order){
      for(const row of s.race.order){
        if(row.player||row.finishTime!=null)continue
        const od=row.car?.d??row.d
        if(Math.abs(od-d)<=520)continue
        const ahead=od>d
        const [rx,ry]=projection(clamp(od,d-650,d+650),row.car?.l??0)
        // Map relative to radar center (0, -25) since we translated to (100,125)
        const dx=rx,dy=ry+25
        const len=Math.hypot(dx,dy)||1
        const edgeX=(dx/len)*86,edgeY=-25+(dy/len)*86
        drawBadge(c,edgeX,edgeY,6.1,ahead?'#59efe4':'#ffae52','#0d181c',String(row.place))
      }
    }else if(s.pair?.peer?.active&&Math.abs(s.pair.peer.d-d)>520){
      const ahead=s.pair.peer.d>d
      drawBadge(c,0,ahead?-111:58,7.2,ahead?'#71f1ee':'#ffae52','#0d181c','P2')
    }
    if(s.racing&&s.rival&&!s.rival.ended){
      const [x,y]=projection(s.rival.d,s.rival.l)
      c.beginPath();c.arc(x,y,3.54,0,TAU)
      c.fillStyle='#12272a';c.strokeStyle='#a5fbff';c.lineWidth=1.48;c.fill();c.stroke()
    }
    if(k-d<598){
      const [x,y]=projection(k)
      c.save();c.translate(x,y);c.rotate(Math.PI/4)
      c.fillStyle='#11191e';c.fillRect(-6,-6,12,12)
      c.fillStyle=k===LENGTH?'white':gold;c.fillRect(-4.4,-4.4,8.8,8.8)
      c.fillStyle='#11191e';c.fillRect(-1.9,-1.9,3.8,3.8)
      c.restore()
    }
    c.rotate(s.yaw-s.camYaw*.42)
    arrow(c)
    c.restore()
    c.beginPath();c.arc(100,100,95.46,0,TAU)
    c.lineWidth=1.01;c.strokeStyle=bezel;c.stroke()
    c.save();c.translate(100,100);c.rotate(-a)
    c.beginPath()
    for(let i=1;i<16;i++){
      const t=i*TAU/16,n=i%4?2.36:4.74
      c.moveTo(Math.sin(t)*94.98,-Math.cos(t)*94.98)
      c.lineTo(Math.sin(t)*(94.98-n),-Math.cos(t)*(94.98-n))
    }
    c.strokeStyle='#fffef994';c.lineWidth=1.06;c.stroke()
    c.translate(0,-94.5);c.rotate(a)
    c.beginPath();c.arc(0,0,8.17,0,TAU)
    c.fillStyle='#131b20da';c.fill()
    c.lineWidth=.85;c.strokeStyle='#e6ecef95';c.stroke()
    c.fillStyle='#ffffff';c.font='600 10.1px "Segoe UI",Arial,sans-serif';c.textAlign='center'
    c.fillText('B',0,3.51)
    c.restore()
  }
}
