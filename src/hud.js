import {icon} from './icons.js'
import {tyreMessage} from './casing.js'
import {touchLayout,setTouch} from './touch.js'
import {Chart} from './chart.js'
import {timeToRepair} from './incident.js'
import {clamp,sections,stageAt,STAGE,LENGTH,finishName,timeStr} from './route.js'
import {outlinedSpeed,dial,startAngle,sweep} from './instruments.js'
import {compass} from './navigation.js'
export {dial}
const $=id=>document.getElementById(id)
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v}
const attribute=(el,key,v)=>{if(el.getAttribute(key)!==v)el.setAttribute(key,v)}

export function lengthLabel(m,imperial=false){
  const n=Math.max(0,m)
  const long=n*(imperial?1/1609.344:.001)
  if(long<.1)return imperial?Math.ceil(n*3.28084)+' ft':Math.ceil(n)+' m'
  return long.toFixed(1)+(imperial?' mi':' km')
}
const waypoint=`<svg viewBox="0 0 24 24" fill="none" class="waypoint" aria-hidden="true">
  <path d="M12 1.65 22.35 12 12 22.35 1.65 12Z" stroke="currentColor" stroke-width="2.35"/>
  <path d="M12 8.95 15.05 12 12 15.05 8.95 12Z" fill="currentColor"/>
</svg>`

// Picture the car looking forward. Keep an individual marker even if two
// tyres fail at once and the text has switched to a count.
function axleDiagram(mask,ruptured){
  let wheels=''
  for(let i=0;i<4;i++){
    const ink=ruptured&(1<<i)?'#ff6246':mask&(1<<i)?'#ffc552':'#b0bdc0'
    wheels+='<rect x="'+(i%2?17.1:.9)+'" y="'+(i<2?3.5:18.5)+'" width="4" height="8" rx="1.25" fill="'+ink+'"/>'
  }
  return '<svg class="axle" viewBox="0 0 22 30" aria-hidden="true"><path fill="none" stroke="#dce8e7" stroke-width="1.2" stroke-linejoin="round" d="M7 25.5V6Q7 2 11 2T15 6V25.5Q15 28 11 28T7 25.5ZM7.3 10H15M7.3 21H15"/>'+wheels+'</svg>'
}

export class HUD{
  constructor(onAction){
    const hud=this.root=$('hud')
    hud.innerHTML=`
      <div class="objective">
        <aside id="standing" hidden><span>Hạng</span><div><strong id="rank">6</strong><small id="field">/ 6</small></div></aside>
        <div class="routeUnit">
          <div class="objectiveTitle"><span id="place"></span><span class="trackRule"><i id="progress"></i></span></div>
          <div class="nextLeg">`+waypoint+`<span id="next"></span><span id="remain">4.0 km</span></div>
          <div id="partner" hidden></div>
          <div id="raceBar" hidden aria-label="Bản đồ vị trí đối thủ toàn tuyến"></div>
          <div class="now" id="now" role="status"></div>
        </div>
      </div>
      <div class="corner">
        <aside id="timer" hidden>
          <span id="discipline">Đua tính giờ</span><strong id="chrono">00:00.000</strong>
          <small id="rival"></small><small id="penalty"></small>
        </aside>
        <div class="quick">
          <button class="tapCamera" data-hold="back" aria-label="Giữ để nhìn ra sau">`+icon('rear',18)+`</button>
          <button class="tapCamera" data-do="camera" aria-label="Đổi góc nhìn">`+icon('view',18)+`</button>
          <button data-do="mapMode" id="mapToggle" aria-label="Đổi bản đồ toàn tuyến" title="Bản đồ toàn tuyến · K">`+icon('pin',18)+`</button>
          <button data-do="sound" id="sound" aria-label="Bật/tắt âm thanh" title="Bật/tắt âm thanh · M"></button>
          <i></i>
          <button data-do="pause" aria-label="Tạm dừng" title="Tạm dừng · Escape">`+icon('pause',18)+`</button>
        </div>
        <div id="fps" hidden></div>
      </div>
      <div class="navigator" title="Nhấn để phóng to / thu nhỏ bản đồ (K)"><canvas id="map" width="448" height="448" aria-label="Bản đồ tuyến đường"></canvas></div>
      <div class="instruments">
        `+dial()+`
        <span id="gear">1</span>
        <span id="speed">0</span>
        <svg id="speedFace" viewBox="-78 -36 156 72" fill="none" stroke="currentColor" stroke-width="5.66" stroke-linecap="butt" stroke-linejoin="round" aria-hidden="true"></svg>
        <span id="units">km/h</span>
        <div class="assists"><span id="abs">ABS</span><span id="driveMode">Êm ái</span><span id="tcs">TCS</span></div>
      </div>
      <strong id="duoCount" hidden aria-live="polite"></strong>
      <button class="signal" id="signal" aria-live="polite" data-do="recover" hidden disabled></button>
      `+touchLayout()
    this.chart=new Chart()
    this.fullMap=false
    this.lowSpec=false
    this.drawMap=compass($('map'),this.chart)
    this.redline=7850
    this.showTime=0;this.nextMap=0
    this.announce=''
    this.isTouch=matchMedia('(pointer:coarse)')
    this.wideCabin=matchMedia('(min-aspect-ratio:4/3)')
    this.mapFrame=hud.querySelector('.navigator')
    this.el={
      place:$('place'),next:$('next'),remain:$('remain'),progress:$('progress'),
      timer:$('timer'),standing:$('standing'),discipline:$('discipline'),
      chrono:$('chrono'),rank:$('rank'),field:$('field'),rival:$('rival'),
      penalty:$('penalty'),fps:$('fps'),speed:$('speed'),speedFace:$('speedFace'),
      gear:$('gear'),driveMode:$('driveMode'),tcs:$('tcs'),abs:$('abs'),
      needle:$('needle'),rpmPath:$('rpmPath'),signal:$('signal'),raceBar:$('raceBar'),
      mapToggle:$('mapToggle')
    }
    this.mapFrame.addEventListener('click',()=>{this.toggleMap()})
    hud.querySelectorAll('button[data-do]').forEach(b=>b.onclick=()=>{onAction(b.dataset.do);b.blur()})
  }
  toggleMap(){
    this.fullMap=!this.fullMap
    this.el.mapToggle?.setAttribute('aria-pressed',String(this.fullMap))
    this.mapFrame.classList.toggle('fullView',this.fullMap)
    this.nextMap=0
    return this.fullMap
  }
  updatePrefs(p){
    $('sound').innerHTML=icon(p.muted?'muted':'volume',20)
    $('sound').setAttribute('aria-pressed',String(!p.muted))
    $('units').textContent=p.imperial?'mph':'km/h'
    this.el.fps.hidden=!p.fps
    $('paddles').hidden=!p.gearbox
    setTouch(this.root,p)
    this.imperial=p.imperial
    this.compact=p.layout===1
    this.lowSpec=!!p.lowSpec
    this.root.classList.toggle('compact',this.compact)
    this.root.querySelector('.instruments').hidden=p.camera===4
    this.dialVisible=p.camera!==4
    this.nextMap=0
  }
  peer(value){
    const partner=$('partner')
    text(partner,value)
    partner.hidden=!value
    if(!value)$('duoCount').hidden=true
  }
  toast(value,seconds=2){
    text($('now'),value)
    $('now').classList.add('in')
    this.showTime=performance.now()+seconds*1000
  }
  expire(now){
    if(this.showTime&&now>this.showTime){$('now').classList.remove('in');this.showTime=0}
  }
  updateRaceBar(s){
    const bar=this.el.raceBar
    const active=(s.competing&&s.race?.order)||s.pair?.peer?.active
    bar.hidden=!active
    if(!active)return
    let html='<i class="raceTrack"></i>'
    if(s.competing&&s.race?.order){
      for(const row of s.race.order){
        const d=clamp(row.finishTime==null?(row.car?.d??row.d):LENGTH,0,LENGTH)
        const pct=(100*d/LENGTH).toFixed(2)
        if(row.player){
          html+='<span class="raceDot me" style="left:'+pct+'%" title="Bạn">'+row.place+'</span>'
        }else{
          html+='<span class="raceDot rival" style="left:'+pct+'%" title="'+row.name+'">'+row.place+'</span>'
        }
      }
    }else if(s.pair?.peer?.active){
      const mePct=(100*clamp(s.d,0,LENGTH)/LENGTH).toFixed(2)
      const pPct=(100*clamp(s.pair.peer.d,0,LENGTH)/LENGTH).toFixed(2)
      html+='<span class="raceDot rival" style="left:'+pPct+'%" title="Đối thủ">P2</span>'
      html+='<span class="raceDot me" style="left:'+mePct+'%" title="Bạn">P1</span>'
    }
    if(bar.innerHTML!==html)bar.innerHTML=html
  }
  update(s,now,fps){
    const el=this.el
    const section=stageAt(s.d)
    const dest=Math.min(LENGTH,(section+1)*STAGE)
    const v=s.kmh*(this.imperial?.621371:1)
    const racing=s.competing&&s.race
    if(this.current!==section||this.mode!==s.mode){
      this.current=section;this.mode=s.mode
      text(el.place,sections[section].name)
      text(el.next,sections[section+1]?.name||finishName)
      el.timer.hidden=!(s.racing||racing)
      el.standing.hidden=!racing
      text(el.discipline,racing?'Đua đường trường':'Đua tính giờ')
      this.root.classList.toggle('inEvent',!!(racing||s.racing))
      this.nextMap=0
    }
    this.root.classList.toggle('rolling',s.started)
    this.expire(now)
    if(now>=this.nextMap){
      const onDash=!this.fullMap&&!this.dialVisible&&s.carId!==2&&this.wideCabin.matches
      if(this.mapFrame.hidden!==onDash)this.mapFrame.hidden=onDash
      if(!this.compact&&!onDash)this.drawMap(s,dest,this.fullMap,this.imperial)
      this.updateRaceBar(s)
      this.nextMap=now+(this.lowSpec?85:48)
      text(el.remain,lengthLabel(dest-s.d,this.imperial))
      el.progress.style.transform='scaleX('+clamp((s.d-section*STAGE)/STAGE,.01,1)+')'
      if(!el.fps.hidden)text(el.fps,fps>0?Math.round(fps)+' FPS':'— FPS')
    }
    if(racing){
      text(el.chrono,timeStr(s.timing))
      const first=racing.place===1,gap=first?racing.behind:racing.ahead
      text(el.rank,String(racing.place))
      text(el.field,'/ '+racing.total)
      el.rival.classList.toggle('ahead',first)
      text(el.rival,s.started&&gap!=null?(first?'Dẫn trước  ':'Phía trước  ')+lengthLabel(gap,this.imperial):'')
      text(el.penalty,'')
    }else if(s.racing){
      text(el.chrono,timeStr(s.timing))
      const target=s.rival,delta=target?.delta??0
      const lead=delta<-.0049
      el.rival.classList.toggle('ahead',lead)
      text(el.rival,target?target.label+'   '+(s.started?(lead?'−':'+')+Math.abs(delta).toFixed(2):timeStr(target.target)):'')
      text(el.penalty,s.penalty?'+'+s.penalty+' s':'')
    }
    if(this.redline!==s.maxRPM){
      this.redline=s.maxRPM
      this.root.querySelector('.rpm').outerHTML=dial(s.maxRPM)
      el.needle=$('needle')
      el.rpmPath=$('rpmPath')
    }
    if(this.dialVisible){
      const rpm=clamp(s.rpm/(1000*Math.ceil(s.maxRPM/1000)),0,1)
      if(!this.compact){
        attribute(el.needle,'transform','rotate('+(startAngle+sweep*rpm).toFixed(3)+' 132 132)')
        attribute(el.rpmPath,'stroke-dasharray',(rpm*100).toFixed(4)+' 100')
        attribute(el.rpmPath,'stroke',s.rpm>.89*s.maxRPM?'#ff634a':'#fff')
      }
      const n=Math.round(v)
      if(n!==this.lastSpeed){
        this.lastSpeed=n
        text(el.speed,String(n))
        el.speedFace.innerHTML=outlinedSpeed(n)
      }
      const manual=s.manual&&!s.autopilot&&s.gear>0
      text(el.gear,s.gear<0?'R':manual?'M'+s.gear:String(s.gear))
      el.gear.classList.toggle('sequential',manual)
      el.gear.classList.toggle('shiftReady',manual&&s.rpm>s.maxRPM*.92)
      text(el.driveMode,s.autopilot?'Giữ ga':s.assist==='sport'?'Thể thao':'Êm ái')
      el.tcs.classList.toggle('active',s.tcs>.14)
      el.abs.classList.toggle('active',s.abs>.14)
    }
    const fade=Math.max(s.ride?.frontFade??0,s.ride?.rearFade??0)
    this.hot=fade>(this.hot?.054:.124)
    const tyre=tyreMessage(s)
    const mechanical=!!(tyre||s.engineDamage>.27||s.tyreDamage?.some(w=>w>.38))
    const touch=this.isTouch.matches
    const repair=!!(s.wrecked||tyre||mechanical&&!this.hot)
    const note=s.wrecked?'Đang khôi phục trong '+Math.max(1,Math.ceil(timeToRepair(s)))+' giây':
      tyre||(this.hot?'Nhiệt độ phanh cao':mechanical?(s.engineDamage>.27?'Hư hỏng động cơ':'Hư hỏng bánh xe'):'')
    let mask=s.ride?.burstMask||0
    if(note)for(let i=0;i<4;i++)if(s.tyreDamage?.[i]>.38||s.ride?.wheels[i]?.pressure<.81)mask|=1<<i
    const burst=s.ride?.burstMask||0
    const key=note?note+','+mask+','+burst+','+touch:''
    if(key!==this.announce){
      this.announce=key
      const sig=el.signal
      sig.hidden=!note
      sig.disabled=!repair
      if(!note){sig.textContent='';sig.removeAttribute('aria-label');return}
      const mark=mask?axleDiagram(mask,burst):icon(this.hot&&!repair?'brake':'car',22)
      const hint=touch?'Chạm để sửa':'Nhấn R để sửa'
      sig.setAttribute('aria-label',note+(repair?'. '+hint:''))
      sig.classList.toggle('severe',!!burst||s.wrecked)
      sig.innerHTML=mark+'<span><b>'+note+'</b>'+(repair?'<small>'+hint+'</small>':'')+'</span>'
    }
  }
}
