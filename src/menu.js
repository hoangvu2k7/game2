import {groups,preferenceRows,touchLabels,adjustVolume,lockReason} from './settings.js'
import {qualityNames} from './fidelity.js'
import {difficultyNames} from './race.js'
import {raceTable,raceResult} from './classification.js'
import {icon,brand} from './icons.js'
import {apertures,focusLabels,cabinFocus} from './lens.js'
import {interiorFirst,limitView,photoCount,photoLabels,photoView} from './photo-views.js'
import {OrbitGesture} from './orbit.js'
import {lookouts} from './lookouts.js'
import {sections,LENGTH,STAGE,bridges,tunnels,altitude,clamp,timeStr,finishName} from './route.js'
import {lineup,colours} from './motor.js'
import {designOptions,designFor,raceNumbers} from './livery.js'
import {weatherNames} from './climate.js'
import {tracks} from './audio.js'
const $=id=>document.getElementById(id)
const row=(id,label,pic,right='')=>'<button class="row" data-action="'+id+'">'+(pic?.startsWith('#')?'<span class="ordinal">'+pic.slice(1)+'</span>':pic?icon(pic):'')+'<span>'+label+'</span>'+(right?'<span class="end">'+right+'</span>':'')+'</button>'
const adjust=(id,label,right,pic)=>row(id,label,pic,icon('left',14)+right+icon('arrow',14))
const hints=(...list)=>'<div class="hints">'+list.map(([id,label,key])=>'<button data-action="'+id+'"><kbd>'+key+'</kbd>'+label+'</button>').join('')+'</div>'
const stats=list=>'<div class="dataRows">'+list.map(([label,val])=>'<div><span>'+label+'</span><b>'+val+'</b></div>').join('')+'</div>'
const labels={
  ...touchLabels,
  layout:['Đầy đủ','Tối giản'],difficulty:difficultyNames,
  quality:['Tự động','Thấp','Trung bình','Cao','Rất cao','Siêu nét'],frameLimit:['60 FPS','30 FPS','Theo màn hình'],
  sky:['Hành trình','Buổi chiều','Hoàng hôn'],weather:weatherNames,
  camera:['Đuôi xe','Rộng','Nắp ca-pô','Cản trước','Buồng lái'],
  track:tracks,assist:['Êm ái','Thể thao'],gearbox:['Tự động','Lẫy số'],rival:['Tự động','Xe dẫn','Tắt']
}
function drawRoute(s,imperial,bookmark){
  const c=$('routeMap').getContext('2d')
  const W=932,H=224
  c.clearRect(0,0,W,H)
  const points=[]
  for(let i=0;i<=480;i++){
    const d=i*50
    points.push([23+i/480*(W-46),156-.343*altitude(d)])
  }
  c.save()
  c.lineWidth=1.5
  c.strokeStyle='#ffffff21'
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,40*i+26);c.lineTo(W,40*i+26);c.stroke()
  }
  c.beginPath()
  c.moveTo(23,182)
  points.forEach(([x,y])=>c.lineTo(x,y))
  c.lineTo(W-23,182);c.closePath()
  const g=c.createLinearGradient(0,31,0,H)
  g.addColorStop(0,'#ffb51256');g.addColorStop(1,'#ffb51202');c.fillStyle=g;c.fill()
  // Bars beneath the longitudinal elevation profile share the portal
  // and abutment stations of the actual road meshes.
  for(const [list,tint] of [[bridges,'#84d5eaad'],[tunnels,'#dadfda7a']]){
    c.fillStyle=tint
    for(const [a,b] of list)c.fillRect(23+a*(W-46)/LENGTH,171,(b-a)*(W-46)/LENGTH,6)
  }
  c.lineJoin='round'
  c.lineWidth=5.1
  const p=Math.round(480*s.d/LENGTH)
  for(const [color,arr] of [['#fff9',points],['#ffb512',points.slice(0,p+1)]]){
    c.strokeStyle=color;c.beginPath();arr.forEach(([x,y])=>c.lineTo(x,y));c.stroke()
  }
  for(let j=0;j<=6;j++){
    const [x,y]=points[j*80]
    c.fillStyle=j*80<=p?'#ffb512':'#eee';c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill()
    c.font='21px Bahnschrift,Arial';c.textAlign='center';c.fillText(imperial?(4*j*.621371).toFixed(j===0?0:1):String(4*j),x,214)
  }
  if(bookmark){
    const [x,y]=points[Math.round(480*bookmark/LENGTH)]
    c.strokeStyle='#81f3e7';c.lineWidth=4
    c.beginPath();c.moveTo(x,y-12);c.lineTo(x+12,y);c.lineTo(x,y+12);c.lineTo(x-12,y);c.closePath();c.stroke()
  }
  // Draw opponent markers on the 24 km elevation map during races / private drive.
  if(s.competing&&s.race?.order){
    for(const row of s.race.order){
      if(row.player)continue
      const od=clamp(row.finishTime==null?(row.car?.d??row.d):LENGTH,0,LENGTH)
      const [ox,oy]=points[Math.min(480,Math.round(480*od/LENGTH))]
      c.fillStyle='#59efe4';c.strokeStyle='#0d1a1f';c.lineWidth=3
      c.beginPath();c.arc(ox,oy,8,0,Math.PI*2);c.fill();c.stroke()
      c.fillStyle='#0a171c';c.font='700 11px Arial,sans-serif';c.textAlign='center'
      c.fillText(String(row.place),ox,oy+4)
    }
  }else if(s.pair?.peer?.active){
    const od=clamp(s.pair.peer.d,0,LENGTH)
    const [ox,oy]=points[Math.min(480,Math.round(480*od/LENGTH))]
    c.fillStyle='#71f1ee';c.strokeStyle='#0d1a1f';c.lineWidth=3
    c.beginPath();c.arc(ox,oy,9,0,Math.PI*2);c.fill();c.stroke()
    c.fillStyle='#0a171c';c.font='700 10px Arial,sans-serif';c.textAlign='center'
    c.fillText('P2',ox,oy+3.5)
  }
  const [x,y]=points[p]
  c.strokeStyle='#ffd854';c.lineWidth=4;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.stroke()
  c.fillStyle='#ffb512';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()
  c.restore()
}
export class Menu {
  constructor(app){
    this.app=app
    this.root=$('overlay')
    this.index=0;this.page='';this.history=[];this.group=0
    this.root.addEventListener('input',e=>adjustVolume(this,e.target,false))
    this.root.addEventListener('change',e=>adjustVolume(this,e.target,true))
    this.root.addEventListener('keydown',e=>{
      // The global bindings ignore inputs so arrow keys operate the slider.
      if(e.target.type==='range'&&e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        this.act('back')
      }
    })
    this.root.addEventListener('focusin',e=>{
      const row=e.target.closest('.row')
      if(row&&this.items?.includes(row))this.highlight(this.items.indexOf(row),false)
    })
    this.root.addEventListener('pointerover',e=>{
      const b=e.target.closest('.row')
      if(b&&e.pointerType!=='touch'&&this.items.includes(b))this.highlight(this.items.indexOf(b),false,false)
    })
    this.root.addEventListener('click',e=>{
      const button=e.target.closest('button[data-action]')
      if(button&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'){
        const {action}=button.dataset
        const end=button.querySelector('.end')
        const less=end?.firstElementChild?.contains(e.target)
        if(this.items?.includes(button))this.index=this.items.indexOf(button)
        this.act(action,less?-1:1)
        button.blur()
      }
    })
    this.gesture=new OrbitGesture()
    const canDrag=()=>['photo','garage','workshop'].includes(this.page)&&!this.app.saving
    this.root.addEventListener('pointerdown',e=>{
      if(!canDrag()||e.target.closest('button,.panel,.hints'))return
      if(!this.gesture.start(e.pointerId,e.clientX,e.clientY))return
      this.root.setPointerCapture(e.pointerId)
      this.root.classList.add('dragging')
    })
    this.root.addEventListener('pointermove',e=>{
      if(canDrag()&&this.gesture.move(this.orbit,e.pointerId,e.clientX,e.clientY))this.app.invalidate()
    })
    const release=e=>{
      if(this.gesture.end(e.pointerId))this.root.classList.remove('dragging')
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.root.addEventListener(ev,release)
    this.root.addEventListener('wheel',e=>{
      if(!canDrag()||e.target.closest('.panel,.hints'))return
      e.preventDefault()
      this.zoom(e.deltaY*.034)
    },{passive:false})
  }
  zoom(step){
    if(this.app.saving)return
    this.orbit.fov=clamp(this.orbit.fov+step,18,72)
    this.app.invalidate()
  }
  show(page,select=0){
    this.app.clearInput()
    this.app.audio.paused(true)
    this.gesture.clear()
    this.page=page
    this.index=select
    this.root.hidden=false
    $('hud').hidden=true
    const narrow=['pause','photo'].includes(page)
    this.root.className=page+(narrow?'':' wide')
    if(page==='photo'){
      this.photoIndex=this.app.prefs.camera===4?interiorFirst:0
      this.orbit=photoView(this.photoIndex,this.app.state.carId)
    }else if(page==='garage'||page==='workshop'){
      if(!this.orbit?.garage)this.orbit={azimuth:.759,pitch:.205,radius:7.78,height:.66,fov:37,shift:.193,garage:true}
    }else if(page==='finish'){
      this.orbit={azimuth:-.412,pitch:.176,radius:5.72,height:1.04,fov:46,shift:.186,finish:true}
    }else this.orbit={azimuth:.137,pitch:.246,radius:5.89,height:.966,fov:43,shift:.194}
    this.build()
    this.app.invalidate()
  }
  go(page,select=0){
    this.history.push([this.page,this.index])
    this.show(page,select)
  }
  back(){
    if(!this.page)return
    if(this.page==='lobby')this.app.duo.closeWaiting()
    if(this.page==='duoFinish'){this.app.duo.disconnect();return}
    if(this.history.length){
      const [p,i]=this.history.pop()
      this.show(p,i)
    }else if(this.page==='finish')this.app.restart()
    else this.close()
  }
  close(){
    this.page=''
    this.history=[]
    this.root.hidden=true
    this.root.replaceChildren()
    this.app.clearInput()
    this.app.audio.paused(false)
    $('hud').hidden=this.app.hideHud
    this.app.invalidate()
  }
  build(){
    const {state:s,prefs:p}=this.app
    const event=s.racing||s.competing
    const labelsMap={lobby:'Lái riêng 2 người',duoFinish:'Punta Stella',exitPair:'Kết thúc?',pause:'Tạm dừng',race:'Đua xe (6 xe)',standings:'Bảng xếp hạng',endRace:'Rời cuộc đua',settings:'Cài đặt',garage:'Ga-ra xe',workshop:'Tùy chỉnh xe',controls:'Điều khiển',route:'Bản đồ lộ trình',lookouts:'Điểm ngắm cảnh',viewpoint:'Di chuyển',trial:'Đua tính giờ',finish:'Về đích',splits:'Thời gian chặng',restart:'Chơi lại',endTrial:'Rời tính giờ',travel:'Di chuyển',bookmark:'Tiếp tục'}
    const km=km=>(km*(p.imperial?.621371:1)).toFixed(1)+(p.imperial?' mi':' km')
    const car=lineup[s.carId]
    const mark=this.app.journey.option(s)
    const bookmark=mark?row('bookmark','Lượt lái đã lưu','pin',km(mark/1000)):''
    const times=s.sectorTimes.length?row('splits','Thời gian chặng','flag'):''
    const normalHints=hints(['resume','Lái ngay','W'],['select','Chọn','Enter'],['back','Quay lại','Esc'])
    const backHint=hints(['select','Chọn','Enter'],['back','Quay lại','Esc'])
    let body='',footer=normalHints
    if(this.page==='pause'){
      const challenge=s.competing?row('standings','Bảng xếp hạng','chequers',s.race.place+' / '+s.race.total)+row('endRace','Rời cuộc đua','road'):
        (s.racing?'':row('race','Đua xe (6 xe)','chequers'))+row('trial',s.racing?'Rời tính giờ':'Đua tính giờ','timer')
      body='<nav>'+row('resume','Tiếp tục lái','resume')+(event&&s.started?'':row('garage','Đổi xe','car'))+
        challenge+row('route','Bản đồ lộ trình','pin')+
        (!event&&this.app.duo.online?row('lobby','Lái riêng 2 người','duo'):'')+bookmark+times+
        row('photo','Chế độ chụp ảnh','photo')+row('settings','Cài đặt & Đồ họa','tune')+row('controls','Điều khiển','controls')+row('restart','Chơi lại','restart')+'</nav>'
      if(s.pair){
        const t=s.pair.peer
        body='<nav>'+row('resume','Tiếp tục lái','resume')+
          (t.active?row('duo-regroup','Tập hợp lại','duo'): '')+
          row('route','Bản đồ lộ trình','pin')+
          row('photo','Chế độ chụp ảnh','photo')+row('settings','Cài đặt & Đồ họa','tune')+row('controls','Điều khiển','controls')+
          row('exitPair','Kết thúc lái chung','close')+'</nav>'
      }
      footer=hints(['select','Chọn','Enter'],['resume','Tiếp tục','Esc'])
      if(matchMedia('(pointer:coarse)').matches){
        const shortcuts=[['repairDrive','Sửa xe','R']]
        if(!event)shortcuts.unshift(['pilotDrive',s.autopilot?'Tắt giữ ga':'Giữ ga','V'])
        footer=hints(...shortcuts)
      }
    }
    if(this.page==='lobby'){
      body=this.app.duo.markup(adjust)
      footer=this.app.duo.waiting?(!this.app.duo.busy?'':hints(['back','Hủy','Esc'])):hints(['back','Quay lại','Esc'])
    }
    if(this.page==='duoFinish'||this.page==='exitPair'){
      const done=this.page==='duoFinish'
      body='<div class="stack"><p class="driveNote">'+(done?'Bạn đã tới ngọn hải đăng. Chờ xe kia về đích hoặc kết thúc cho cả hai.':'Cả hai tay đua sẽ quay về chế độ chơi đơn.')+'</p>'+
        (done?'':row('resume','Tiếp tục lái','resume'))+row('duo-leave','Kết thúc cho cả hai','close')+'</div>'
      footer=done?'':backHint
    }
    if(this.page==='controls'){
      const keys=[['Tăng ga',['W','↑']],['Phanh / Lùi',['S','↓']],['Đánh lái',['A','D','←','→']],['Phanh tay',['Space']],['Về số / Lên số',['Z','X']],['Khôi phục & sửa xe',['R']],['Đổi góc nhìn',['C']],['Nhìn trái / phải',['Q','E']],['Nhìn ra sau',['B']],['Bật/tắt giữ ga',['V']],['Bản đồ toàn tuyến',['K']],['Chế độ chụp ảnh',['P']],['Ẩn/hiện HUD',['H']],['Âm thanh / Đổi nhạc',['M','N']],['Toàn màn hình',['F']],['Tạm dừng',['Esc']]]
      body='<div class="stack">'+stats(keys.map(([name,keys])=>[name,keys.map(v=>'<kbd>'+v+'</kbd>').join('')]))+'<div class="detail">Tay cầm · Cần trái để lái. Cò trái/phải để phanh và ga. Cần phải để quan sát hoặc kéo xuống nhìn ra sau. LB và RB để sang số. A phanh tay, Y đổi góc nhìn, X sửa xe, Menu tạm dừng. Trong Chụp ảnh, nhấn C đổi 7 góc máy, F và G chỉnh khẩu độ và tiêu cự.</div></div>'
      if(matchMedia('(pointer:coarse)').matches){
        const sliding=p.steering===0
        body='<div class="stack touchGuide">'+
          [['steer','Đánh lái',sliding?'Vuốt vô lăng sang trái hoặc phải. Thả tay để trả lái.':'Giữ nút trái hoặc phải để rẽ.'],
          ['brake','Bàn đạp','Nhấn bàn đạp cao để tăng ga hoặc bản rộng để phanh. Giữ phanh khi xe dừng để lùi.'],
          ['rear','Góc nhìn','Chạm biểu tượng camera để đổi góc. Giữ biểu tượng gương để nhìn ra sau.'],
          ['tune','Tùy chỉnh','Mở Cài đặt → Cảm ứng để đổi bên bàn đạp hoặc chỉnh kích thước nút.'],
          ['restart','Sửa xe','Chạm vào cảnh báo hư hỏng để sửa xe, hoặc chọn Sửa xe trong menu Tạm dừng.']].map(([pic,title,desc])=>
            '<div>'+icon(pic)+'<div><b>'+title+'</b><p>'+desc+'</p></div></div>').join('')+'</div>'
      }
      footer=hints(['back','Quay lại','Esc'])
    }
    if(this.page==='settings'){
      body=preferenceRows(this.app,labels,this.group)
      footer=hints(['nextTab','Mục khác','Q / E'],['decrease','Giảm','←'],['increase','Tăng','→'],['back','Quay lại','Esc'])
    }
    if(this.page==='garage'){
      const paint=p.paints[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.year+'</div><div class="subhead">'+car.name+'</div><div class="detail">'+car.type+'</div>'+
       stats([['Công suất',car.power+' hp'],['Trọng lượng',car.weight.toLocaleString('en-US')+' kg'],['Tốc độ tối đa',Math.round(car.speed*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')]])+
       '<div class="kicker">'+colours[paint][0]+'</div><div class="swatches">'+colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+'</div>'+
       lineup.map((v,i)=>row('car-'+i,v.name,'#0'+(i+1),s.carId===i?icon('check'):'')).join('')+
       row('workshop','Tùy chỉnh ngoại hình','tune',icon('arrow',15))+'</div>'
      footer=hints(['decrease','Màu sơn','←'],['increase','Màu sơn','→'],['front','Xoay góc','C'],['back','Xong','Esc'])
    }
    if(this.page==='workshop'){
      const paint=p.paints[s.carId]
      const order=p.designs[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.name+'</div><div class="subhead">'+colours[paint][0]+(order[0]===2?' &nbsp; Nº '+raceNumbers[s.carId]:'')+'</div>'+
        '<div class="swatches">'+colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+'</div>'+
        adjust('repaint','Màu sơn',colours[paint][0])+
        designOptions.map((choices,i)=>adjust('order-'+i,['Kiểu tem','Bề mặt sơn','Mâm xe'][i],choices[order[i]])).join('')+
        row('factory','Khôi phục mặc định','restart')+'</div>'
      footer=hints(['decrease','Trước','←'],['increase','Sau','→'],['front','Xoay góc','C'],['back','Xong','Esc'])
    }
    if(this.page==='route'){
      body='<div class="stack"><div class="kicker">Passo Sera &nbsp; / &nbsp; '+km(24)+'</div><canvas id="routeMap" width="932" height="224"></canvas>'+bookmark+
       (event?'':row('lookouts','Các điểm ngắm cảnh','view',icon('arrow',15)))+
       sections.map((v,i)=>row('sector-'+i,v.name,'#0'+(i+1),km(i*4))).join('')+
       '<p class="detail">'+(event?'Chấm xanh trên bản đồ là vị trí hiện tại của đối thủ. Hoàn tất hoặc rời cuộc đua để chọn chặng khác.':'Chọn một khu vực để bắt đầu chuyến đi mới tại đó.')+'</p></div>'
      footer=backHint
    }
    if(this.page==='lookouts'){
      body='<div class="stack"><div class="kicker">Passo Sera &nbsp; / &nbsp; '+km(24)+'</div>'+
        lookouts.map(({d,name},i)=>row('site-'+i,name,'#'+String(i+1).padStart(2,'0'),km(d/1000))).join('')+'</div>'
      footer=backHint
    }
    if(this.page==='viewpoint'){
      const site=lookouts[this.site]
      body='<div class="stack"><div class="kicker">'+site.section+' &nbsp; / &nbsp; '+km(site.d/1000)+'</div><div class="subhead">'+site.name+'</div>'+
        '<div class="detail">'+site.description+'</div><br>'+row('siteNow','Khởi hành ngay','resume')+row('back','Quay lại','left')+'</div>'
      footer=backHint
    }
    if(this.page==='race'){
      body='<div class="stack"><div class="kicker">Passo Sera &nbsp; / &nbsp; '+km(24)+'</div><div class="subhead">Đua 6 xe tới '+finishName+'</div>'+
        '<div class="detail">Nhấn ga để xuất phát. Xe cán đích đầu tiên giành chiến thắng. Xem vị trí đối thủ theo thời gian thực ngay trên bản đồ mini hoặc nhấn phím K để mở bản đồ toàn tuyến!</div>'+
        raceTable(s,p)+row('raceNow','Bắt đầu đua','chequers')+adjust('set-difficulty','Độ khó',difficultyNames[p.difficulty])+row('back','Quay lại','left')+'</div>'
      footer=backHint
    }
    if(this.page==='standings'){
      body='<div class="stack"><div class="kicker">'+difficultyNames[s.race.difficulty]+' &nbsp; / &nbsp; '+km(24)+'</div><div class="subhead">'+(s.finished?raceResult(s):timeStr(s.timing))+'</div>'+
        raceTable(s,p)+row('back','Quay lại','left')+'</div>'
      footer=backHint
    }
    if(['restart','trial','endTrial','endRace','travel','bookmark'].includes(this.page)){
      const message={
        restart:['Về vạch xuất phát','Thao tác này sẽ bắt đầu lại toàn bộ tuyến đường.','Chơi lại','restartNow'],
        trial:['Một cung đường. Sáu chặng.','Chạy hết '+km(24)+' tới '+finishName+' tính giờ. Không có xe cộ hay giữ ga. Va chạm và sửa xe sẽ bị cộng thời gian.','Bắt đầu tính giờ','trialNow'],
        endRace:['Chuyển về lái tự do','Kết thúc cuộc đua này và tiếp tục tại đây với xe đã được sửa.','Rời cuộc đua','endRaceNow'],
        endTrial:['Chuyển về lái tự do','Kết thúc lượt tính giờ này và tiếp tục lái tự do tại đây.','Rời tính giờ','endTrialNow'],
        bookmark:[sections[Math.floor(mark/STAGE)].name,'Tiếp tục tại '+km(mark/1000)+' với xe '+car.name+'. Bạn sẽ xuất phát trong trạng thái xe đã được sửa.','Tiếp tục chuyến đi','bookmarkNow'],
        travel:[sections[this.choice||0].name,'Bắt đầu chuyến đi mới tại đây với chiếc xe hiện tại của bạn.','Khởi hành','travelNow']
      }[this.page]
      const line=this.app.trial.target(p.rival)
      const rival=line===this.app.trial.best&&line?'Kỷ lục cá nhân':line?(p.rival===0?'Tự động':'Xe dẫn'):'Tắt'
      body='<div class="stack"><div class="subhead">'+message[0]+'</div><div class="detail">'+message[1]+'</div>'+
        (this.page==='trial'?stats([['Kỷ lục cá nhân',p.best?timeStr(p.best):'—']]):'<br>')+
        row(message[3],message[2],'resume')+(this.page==='trial'?adjust('set-rival','Đối thủ',rival+(line?' · '+timeStr(line.duration):'')):'')+row('back','Quay lại','left')+'</div>'
      footer=backHint
    }
    if(this.page==='splits'){
      body='<div class="stack"><div class="kicker">'+(s.competing?'Đua đường trường':s.racing?'Đua tính giờ':'Lái tự do')+' &nbsp; / &nbsp; '+car.name+'</div>'+
        this.app.sectors.table(s,this.app.trial,p)+row('back','Quay lại','left')+'</div>'
      footer=backHint
    }
    if(this.page==='finish'&&s.competing){
      const h=s.race.place===1?'Vô địch!':'Hạng '+s.race.place+' / '+s.race.total
      labelsMap.finish=h
      body='<div class="stack"><div class="kicker">'+difficultyNames[s.race.difficulty]+' &nbsp; / &nbsp; '+finishName+' &nbsp; / &nbsp; '+km(24)+'</div>'+
        '<div class="subhead">'+timeStr(s.timing)+(s.race.place>1?' &nbsp; <small>+'+s.race.leaderGapTime.toFixed(3)+' s</small>':'')+'</div>'+
        raceTable(s,p)+row('restartNow','Đua lại','restart')+times+row('freeNow','Lái tự do','road')+row('photo','Chế độ chụp ảnh','photo')+'</div>'
      footer=hints(['select','Chọn','Enter'])
    }else if(this.page==='finish'){
      body='<div class="stack"><div class="kicker">'+(s.racing?(this.app.record?'Kỷ lục cá nhân mới!':'Hoàn thành tính giờ'):'Hoàn thành chuyến đi')+'</div><div class="subhead">'+finishName+'</div>'+
        stats([['Quãng đường',km((LENGTH-s.entry)/1000)],['Thời gian',timeStr(s.timing)],['Tốc độ tối đa',Math.round(s.peak*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')],s.racing?['Phạt thời gian','+'+s.penalty+' s']:['Vượt xe',String(s.passes)]])+
        row('restartNow',s.racing?'Thử lại':'Lái lại','restart')+times+(s.racing?row('freeNow','Lái tự do','road'):row('trialNow','Đua tính giờ','timer'))+row('photo','Chế độ chụp ảnh','photo')+(s.racing?'':row('route','Bản đồ lộ trình','pin'))+'</div>'
      footer=hints(['select','Chọn','Enter'])
    }
    if(this.page==='photo'){
      const seated=!!this.orbit.seat
      const title=photoLabels[this.photoIndex]+(seated?' · Kéo để nhìn xung quanh':' · Kéo để xoay quanh xe')
      const focus=seated?cabinFocus:focusLabels
      this.root.innerHTML='<div class="tip">'+title+' &nbsp; · &nbsp; Cuộn hoặc chụm ngón tay để phóng to</div>'+
        '<div class="focusRing"><button data-action="aperture" aria-label="Khẩu độ" title="Khẩu độ (F)">'+icon('iris',18)+apertures[this.orbit.aperture]+'</button>'+
        (this.orbit.aperture?'<button data-action="focus" aria-label="Khoảng lấy nét" title="Tiêu cự (G)">'+icon('view',17)+focus[this.orbit.focus]+'</button>':'')+'</div><div class="hints">'+
        ['front','set-sky','download','back'].map((a,i)=>'<button data-action="'+a+'">'+icon(['view','sun','save','close'][i])+' '+['Góc máy','Ánh sáng','Lưu ảnh','Thoát'][i]+'</button>').join('')+'</div>'
    }else{
      const meta=car.name+'<i></i><span class="dim">'+km(s.d/1000)+'</span>'
      this.root.innerHTML='<div class="panel">'+brand+'<h1>'+labelsMap[this.page]+'</h1>'+body+'</div><div class="breadcrumb">'+meta+'</div>'+footer
    }
    if(this.page==='lobby')this.app.duo.bind()
    if(this.page==='route')drawRoute(s,p.imperial,mark)
    this.items=Array.from(this.root.querySelectorAll('.row'))
    // Keep headings visible on short screens when opening a page. Otherwise
    // scrolling the first action into view skips the brief above a race grid.
    this.highlight(this.index,false,this.index!==0)
  }
  highlight(i,notify=true,scroll=true){
    if(!this.items?.length)return
    const len=this.items.length
    i=(i+len)%len
    if(i!==this.index&&notify)this.app.audio.cue('tap')
    this.index=i
    this.items.forEach((b,k)=>b.classList.toggle('selected',k===i))
    if(this.page==='settings'){
      const [, ,help]=groups[this.group][1][i]
      const text=this.root.querySelector('.optionHelp')
      if(text)text.textContent=help
    }
    if(scroll&&this.page!=='splits')this.items[i].scrollIntoView({block:'nearest'})
  }
  move(step){
    if(this.page==='photo'){
      if(this.app.saving)return
      this.orbit.pitch+=step*.055
      if(this.orbit.seat)limitView(this.orbit)
      else this.orbit.pitch=clamp(this.orbit.pitch,.034,1.36)
      this.app.invalidate()
    }else if(!this.items?.length||this.page==='splits'){
      const box=this.root.querySelector('.stack')
      if(box)box.scrollTop+=step*64
    }else this.highlight(this.index+step)
  }
  key(code){
    if(this.page==='settings'&&(code==='KeyQ'||code==='KeyE')){
      this.act('tab-'+((this.group+groups.length+(code==='KeyQ'?-1:1))%groups.length))
      return
    }
    if(code==='Escape'||code==='KeyP'&&this.page==='photo'){this.act('back');return}
    if(this.page==='photo'&&(code==='KeyF'||code==='KeyG')){
      this.act(code==='KeyF'?'aperture':'focus');return
    }
    if(code==='KeyC'&&['photo','garage','workshop'].includes(this.page)){this.act('front');return}
    if(code==='KeyW'&&this.page==='pause'){this.act('resume');return}
    if(code==='ArrowDown'||code==='KeyS')this.move(1)
    if(code==='ArrowUp'||code==='KeyW')this.move(-1)
    if(code==='ArrowLeft'||code==='KeyA')this.act('decrease')
    if(code==='ArrowRight'||code==='KeyD')this.act('increase')
    if(code==='Enter'||code==='Space')this.act(this.page==='photo'?'download':'select')
    if(this.page==='photo'&&(code==='Equal'||code==='NumpadAdd'))this.zoom(-2)
    if(this.page==='photo'&&(code==='Minus'||code==='NumpadSubtract'))this.zoom(2)
  }
  async act(name,step=1){
    const app=this.app,p=app.prefs,s=app.state
    const event=s.racing||s.competing
    if(this.busy||this.page==='photo'&&app.saving&&name!=='back'&&name!=='resume')return
    if(this.page==='settings'&&name==='nextTab')name='tab-'+((this.group+1)%groups.length)
    if(this.page==='settings'&&name.startsWith('tab-')){
      const index=Number(name.slice(4))
      if(groups[index]){
        this.group=index;this.index=0;this.build();app.audio.cue('tap')
      }
      return
    }
    if(name.startsWith('duo-')){
      app.audio.cue('tap')
      await app.duo.act(name.slice(4),step)
      return
    }
    if(name==='lobby'&&(event||s.pair||!app.duo.online))return
    if(s.pair&&['set-traffic','set-sky','set-weather','set-cinematic','set-rival','garage','route','race','trial','restart','restartNow'].includes(name))return
    if(name==='select'){
      if(this.items[this.index])this.act(this.items[this.index].dataset.action,step)
      return
    }
    if(name==='increase'||name==='decrease'){
      const right=name==='increase'
      if(this.page==='garage'){
        this.act('paint-'+((p.paints[s.carId]+colours.length+(right?1:-1))%colours.length))
      }else if(this.page==='photo'){
        this.orbit.azimuth+=right?.139:-.139;limitView(this.orbit);app.invalidate()
      }else if(this.page==='lobby'&&['duo-car','duo-sector'].includes(this.items[this.index]?.dataset.action))this.act('select',right?1:-1)
      else if(this.page==='settings'||this.page==='workshop'&&this.items[this.index]?.dataset.action!=='factory')this.act('select',right?1:-1)
      else if(this.page==='trial')this.act('set-rival',right?1:-1)
      else if(this.page==='race')this.act('set-difficulty',right?1:-1)
      return
    }
    if((name==='repairDrive'||name==='pilotDrive')&&this.page==='pause'){
      this.close()
      app.action(name==='repairDrive'?'recover':'pilot')
      return
    }
    if(name==='back'||name==='resume'){
      app.audio.cue('back')
      if(name==='back')this.back()
      else this.close()
      return
    }
    if(name==='aperture'||name==='focus'){
      if(this.page!=='photo'||app.saving||name==='focus'&&!this.orbit.aperture)return
      const n=name==='focus'?(this.orbit.seat?cabinFocus:focusLabels).length:apertures.length
      this.orbit[name]=(this.orbit[name]+step+n)%n
      this.build();app.invalidate();app.audio.cue('tap');return
    }
    if(name==='front'){
      if(this.page==='photo'){
        if(app.saving)return
        this.photoIndex=(this.photoIndex+1)%photoCount
        this.orbit=photoView(this.photoIndex,s.carId,this.orbit)
        this.build()
      }else this.orbit.azimuth=Math.cos(this.orbit.azimuth)>0?2.385:.759
      app.invalidate();return
    }
    if(name==='download'){
      app.photo();app.audio.cue('confirm');return
    }
    if(name.startsWith('set-')){
      const key=name.slice(4)
      if(lockReason(app,key))return
      if(event&&(key==='traffic'||key==='cinematic'||key==='difficulty')||s.competing&&key==='rival')return
      if(key==='fullscreen'){await app.fullscreen()}
      else if(key==='sfx'||key==='music'){
        p[key]=clamp(Math.round(100*p[key]+step*5),0,100)/100
        p.muted=false
      }else if(labels[key]){
        const n=labels[key].length
        p[key]=(p[key]+step+n)%n
        if(key==='track'){app.audio.switchTrack(p.track);p.muted=false;if(!p.music)p.music=.35}
      }else if(key==='cinematic'){
        if(!event&&!app.reducedMotion.matches)p.cinematic=!p.cinematic
      }else if(key!=='traffic'||!event)p[key]=!p[key]
      app.applyPrefs()
      this.build();app.audio.cue('tap');return
    }
    app.audio.cue('confirm')
    if(event&&s.started&&(name.startsWith('car-')||name.startsWith('paint-')||name.startsWith('order-')||['factory','repaint','garage','workshop'].includes(name)))return
    if(event&&(name.startsWith('site-')||name.startsWith('sector-')||['siteNow','travelNow','bookmarkNow','race','raceNow','lookouts','trialNow'].includes(name)))return
    if(s.competing&&['trial','endTrial','endTrialNow'].includes(name))return
    if(!s.competing&&['endRace','endRaceNow','standings'].includes(name))return
    if(name==='raceNow'){app.restart(0,'race');return}
    if(name==='endRaceNow'){app.restart(s.d,'drive');return}
    if(name.startsWith('car-')){
      const id=Number(name.slice(4))
      this.busy=true
      try{await app.select(id);this.index=id;this.build()}finally{this.busy=false}
      return
    }
    if(name==='factory'||name==='repaint'||name.startsWith('order-')){
      const id=s.carId
      if(name==='factory'){
        p.designs[id]=designFor()
        p.paints[id]=lineup[id].tint
      }else if(name==='repaint'){
        p.paints[id]=(p.paints[id]+step+colours.length)%colours.length
      }else{
        const slot=Number(name.slice(6)),n=designOptions[slot].length
        p.designs[id][slot]=(p.designs[id][slot]+step+n)%n
      }
      app.setPaint();this.build();return
    }
    if(name.startsWith('paint-')){
      p.paints[s.carId]=Number(name.slice(6))
      app.setPaint();this.build();return
    }
    if(name.startsWith('site-')){
      const i=Number(name.slice(5))
      if(Number.isInteger(i)&&lookouts[i]){this.site=i;this.go('viewpoint')}
      return
    }
    if(name==='siteNow'){
      const site=lookouts[this.site]
      if(site&&this.page==='viewpoint')app.restart(site.d,'drive')
      return
    }
    if(name.startsWith('sector-')){
      this.choice=Number(name.slice(7));this.go('travel');return
    }
    if(name==='trialNow'){app.restart(0,'trial');return}
    if(name==='freeNow'){app.restart(0,'drive');return}
    if(name==='endTrialNow'){s.mode='drive';app.trial.start(s);s.valid=false;s.penalty=0;app.applyPrefs();this.close();return}
    if(name==='restartNow'){app.restart();return}
    if(name==='bookmarkNow'){
      const d=app.journey.option(s)
      if(d)app.restart(d,'drive')
      else this.back()
      return
    }
    if(name==='travelNow'){app.restart(this.choice*STAGE,'drive');return}
    if(name==='garage')this.go(name,s.carId)
    else if(name==='trial'&&s.racing)this.go('endTrial')
    else this.go(name)
  }
}
