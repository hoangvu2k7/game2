import {icon} from './icons.js'
import {clamp} from './route.js'

export const touchLabels={
  steering:['Thanh trượt','Nút bấm'],
  reach:['Ngắn','Chuẩn','Dài'],
  controlSize:['Nhỏ','Vừa','Lớn'],
  contrast:['Nhẹ','Chuẩn','Rõ']
}
export const groups=[
  ['Hình ảnh',[
    ['lowSpec','Chế độ máy yếu','Giảm độ phân giải, tắt phản chiếu mặt đường, giảm bóng đổ và mật độ cây để tăng FPS tối đa.'],
    ['quality','Chất lượng đồ họa','Mức cao hơn vẽ thêm cây cối, đá và chi tiết ven đường ở xa.'],
    ['roadReflections','Phản chiếu mặt đường','Tắt để tăng đáng kể hiệu năng trên card đồ họa tích hợp hoặc máy yếu.'],
    ['particles','Mưa & hiệu ứng hạt','Hiển thị hạt mưa, lá bay và bụi nước khi chạy xe.'],
    ['dynamic','Độ phân giải thích ứng','Tự điều chỉnh độ phân giải khi đang lái để giữ hình ảnh mượt mà.'],
    ['frameLimit','Giới hạn khung hình','Chọn 30 FPS để tiết kiệm pin và ổn định hơn trên máy yếu.'],
    ['motion','Làm mờ chuyển động','Tạo hiệu ứng mờ tốc độ cho mặt đường và cảnh vật.'],
    ['fps','Hiện FPS','Hiển thị tốc độ khung hình trung bình ở góc màn hình.'],
    ['fullscreen','Toàn màn hình','Hiển thị trò chơi toàn màn hình khi trình duyệt hỗ trợ.']
  ]],
  ['Lái xe',[
    ['assist','Hỗ trợ lái','Êm ái giúp giữ làn dễ hơn. Thể thao cho phép đuôi xe trượt tự do hơn.'],
    ['gearbox','Hộp số','Tự động chuyển số hoặc tự sang số bằng lẫy.'],
    ['traffic','Xe cộ trên đường','Thêm xe đi cùng chiều và ngược chiều khi lái tự do.'],
    ['rival','Bóng xe đối thủ','Đua với kỷ lục cá nhân hoặc xe dẫn đường.'],
    ['cinematic','Quay chậm va chạm','Làm chậm khung hình trong giây lát sau cú va chạm mạnh.'],
    ['vibration','Rung tay cầm','Cảm nhận mặt đường và va chạm trên tay cầm có hỗ trợ rung.']
  ]],
  ['Góc nhìn',[
    ['camera','Góc quay','Chọn vị trí đặt camera. Nhấn C khi đang lái để đổi góc.'],
    ['hands','Găng tay tài xế','Hiển thị bàn tay người lái trong buồng lái.'],
    ['sky','Ánh sáng','Hành trình sẽ thay đổi vị trí mặt trời theo quãng đường.'],
    ['weather','Thời tiết','Mưa làm giảm tầm nhìn, nhiệt độ mặt đường và độ bám lốp.'],
    ['layout','Giao diện đồng hồ','Tối giản sẽ ẩn bản đồ và đồng hồ vòng tua.'],
    ['imperial','Đơn vị tốc độ','Dùng km/h (mét) hoặc mph (dặm).']
  ]],
  ['Âm thanh',[
    ['muted','Âm thanh','Tắt hoặc bật toàn bộ âm thanh trong game.'],
    ['sfx','Động cơ & đường','Điều chỉnh âm lượng động cơ, xe cộ, thời tiết và va chạm.'],
    ['music','Nhạc nền','Điều chỉnh âm lượng nhạc trong xe.'],
    ['track','Bài nhạc','Nhấn N khi đang lái để đổi bài hát.']
  ]],
  ['Cảm ứng',[
    ['steering','Điều khiển lái','Vuốt thanh trượt để đánh lái mượt, hoặc nhấn nút trái/phải.'],
    ['reach','Hành trình lái','Mức ngắn cần ít thao tác ngón tay hơn để đánh hết lái.'],
    ['leftPedals','Vị trí bàn đạp','Đổi chỗ vô lăng và chân ga cho người thuận tay trái.'],
    ['controlSize','Kích thước nút','Chọn kích thước nút bấm phù hợp với tay của bạn.'],
    ['contrast','Độ rõ nút','Điều chỉnh độ tương phản của các nút trên mặt đường.']
  ]]
]
export function lockReason(app,key){
  const s=app.state,event=s.racing||s.competing
  if(s.pair&&['weather','sky'].includes(key))return 'Do chủ phòng đặt'
  if(s.pair&&['traffic','rival','cinematic'].includes(key))return 'Lái riêng 2 người'
  if(event&&['traffic','cinematic'].includes(key)||s.competing&&key==='rival')return s.racing?'Tắt khi tính giờ':'Tắt khi đang đua'
  if(key==='cinematic'&&app.reducedMotion.matches)return 'Giảm chuyển động'
  if(key==='reach'&&app.prefs.steering===1)return 'Chỉ thanh trượt'
  if(key==='fullscreen'&&document.fullscreenEnabled===false)return 'Không khả dụng'
  return ''
}
export function preferenceRows(app,labels,group){
  const p=app.prefs
  const tabs='<div class="settingTabs" role="group" aria-label="Danh mục cài đặt">'+
    groups.map(([title],i)=>'<button data-action="tab-'+i+'" aria-pressed="'+(i===group)+'">'+title+'</button>').join('')+'</div>'
  const items=groups[group][1].map(([key,title,help])=>{
    const action='set-'+key
    const blocked=lockReason(app,key)
    let control,extra=''
    if(blocked)control='<span class="disabledReason">'+blocked+'</span>'
    else if(key==='sfx'||key==='music'){
      const percent=Math.round(100*p[key])
      return '<label class="row soundLevel" data-action="'+action+'"><span>'+title+'</span><input aria-label="'+title+'" type="range" min="0" max="100" step="1" value="'+percent+'" style="--volume:'+percent+'%"><output>'+percent+'%</output></label>'
    }else if(key in labels||key==='imperial'||key==='leftPedals'){
      const value=key==='imperial'?p.imperial?'mph':'km/h':key==='leftPedals'?p.leftPedals?'Trái':'Phải':labels[key][p[key]]
      control='<span class="end options">'+icon('minus',18)+'<b>'+value+'</b>'+icon('plus',18)+'</span>'
    }else{
      const on=key==='muted'?!p.muted:key==='fullscreen'?!!document.fullscreenElement:!!p[key]
      control='<span class="switch" aria-hidden="true"></span>'
      extra=' role="switch" aria-checked="'+on+'"'
    }
    return '<button class="row" data-action="'+action+'"'+extra+(blocked?' aria-disabled="true"':'')+'><span>'+title+'</span>'+control+'</button>'
  })
  return tabs+'<nav class="setList" aria-label="'+groups[group][0]+'">'+items.join('')+'</nav><p class="optionHelp"></p>'
}
export function adjustVolume(menu,target,commit){
  const row=target.closest('.soundLevel')
  if(!row)return
  const app=menu.app,name=row.dataset.action.slice(4)
  const value=clamp(Math.round(Number(target.value)),0,100)
  target.style.setProperty('--volume',value+'%')
  row.querySelector('output').textContent=value+'%'
  app.prefs[name]=value/100
  app.prefs.muted=false
  menu.root.querySelector('[data-action="set-muted"]')?.setAttribute('aria-checked','true')
  app.audio.apply()
  if(commit){
    app.hud.updatePrefs(app.prefs)
    app.save()
  }
}
