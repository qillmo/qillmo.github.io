// นับคนเปิดหน้าและคนกดดาวน์โหลด PDF ผ่าน GoatCounter (ไม่ใช้คุกกี้)
// ใส่รหัสเว็บที่ได้ตอนสมัคร เช่น สมัครได้ qillmo.goatcounter.com ให้ใส่ 'qillmo'
// ถ้าเว้นว่างไว้ จะไม่ส่งข้อมูลใดๆ
const GOATCOUNTER_CODE = '';

if (GOATCOUNTER_CODE) {
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
  document.head.append(s);
}
