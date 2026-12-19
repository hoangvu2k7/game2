import {stageAt,sections} from './route.js'

// Each station gives the driver a short approach to the subject. World
// distance is always metres, including when the HUD displays miles.
export const lookouts=[
  [2226,'Làng ven hồ','Đi dọc bờ hồ qua tháp chuông và những ngôi nhà đá cổ.'],
  [2984,'Pháo đài trên đảo','Nhìn sang trái qua mặt nước từ cầu cạn tới Rocca dell’Airone.'],
  [4068,'Thác nước trong rừng','Dòng thác đổ xuống con suối bên phải, ngay sau lan can gỗ.'],
  [8180,'Quảng trường San Luca','Đi qua nhà thờ và đài phun nước ở khu phố cổ San Luca.'],
  [8708,'Cảng cũ','Nhìn về phía những chiếc thuyền và xưởng đóng tàu mái vòm bên trái.'],
  [14068,'Cầu cạn trên cao','Rời khỏi tán rừng tiến ra cây cầu dài bắc qua thung lũng Val di Rocca.'],
  [17168,'Tuyến cáp treo','Ngắm nhìn các cabin băng qua trên đỉnh đèo phủ tuyết.'],
  [18160,'Đài thiên văn','Nhìn sang trái thấy kính viễn vọng đang chuyển động trong vòm kẽm.'],
  [20813,'Cung đường hoàng hôn','Ôm cua trên cao dọc Costa d’Oro hướng ra bờ biển.'],
  [23910,'Punta Stella','Vào khúc cua cuối cùng bên ngọn hải đăng và ánh đèn xoay.']
].map(([d,name,description])=>({d,name,description,section:sections[stageAt(d)].name}))
