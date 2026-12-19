import {lineup,colours} from './motor.js'
import {raceGrid} from './race.js'
import {timeStr} from './route.js'
import {lengthLabel} from './hud.js'

// Keep finished times separate from the live distance to the leader.
// The field freezes the instant you cross. No invented times for cars behind.
export function raceTable(s,p){
  const grid=!s.competing
  const rows=grid?[...raceGrid,{name:'Bạn',player:true,carId:s.carId}]:s.race.order
  const first=rows[0]
  const gap=r=>{
    if(grid)return ''
    if(r===first)return r.finishTime==null?'Dẫn đầu':timeStr(r.finishTime)
    if(r.finishTime!=null)return '+'+(r.finishTime-first.finishTime).toFixed(3)+' s'
    const d=first.d-r.d
    if(d<.05)return 'Ngang nhau'
    return lengthLabel(d,p.imperial)+(first.finishTime==null?'':' nữa')
  }
  return '<table class="lapChart places"><thead><tr><th>Hạng</th><th>Tay đua</th><th>Xe</th>'+
    (grid?'':'<th>'+(first.finishTime==null?'Cách':'Kết quả')+'</th>')+'</tr></thead><tbody>'+
    rows.map((r,i)=>{
      const tint=r.player?p.paints[s.carId]:r.tint
      return '<tr'+(r.player?' class="playerRow"':'')+'><td>'+(i+1)+'</td><th scope="row">'+r.name+'</th>'+
        '<td><i style="--paint:'+colours[tint][1]+'"></i>'+lineup[r.carId].name+'</td>'+
        (grid?'':'<td>'+gap(r)+'</td>')+'</tr>'
    }).join('')+'</tbody></table>'
}
export function raceResult(s){
  const r=s.race
  const pos=['Vô địch','Hạng 2','Hạng 3','Hạng 4','Hạng 5','Hạng 6'][r.place-1]
  return '<span class="raceResult">'+pos+'</span> &nbsp; '+timeStr(s.timing)
}
