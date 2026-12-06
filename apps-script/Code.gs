/**
 * Nhận thông tin khách để lại trên trelliavn.com (form Liên hệ + popup)
 * và ghi thêm một dòng vào Google Sheet "Khách hàng website trelliavn.com".
 *
 * Triển khai (script.google.com, tài khoản minhtriet.tbs):
 *   Deploy → New deployment → Web app
 *     - Execute as: Me
 *     - Who has access: Anyone
 * Dán URL .../exec vào "formEndpoint" trong site.config.json rồi chạy: npm run deploy
 * Sửa code xong: Deploy → Manage deployments → Edit → Version: New version (giữ nguyên URL).
 */
const SHEET_ID = '1D52pN3Zbr1s64hby4hwhJT6oIHMYNrnTGOn0AZCzpco';
const TZ = 'Asia/Ho_Chi_Minh';
const HEADERS = ['Thời gian', 'Họ và tên', 'Số điện thoại', 'Nhu cầu', 'Ghi chú', 'Form', 'Trang', 'Trạng thái'];
const PHONE_RE = /^(0|84)(3|5|7|8|9)\d{8}$/;

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return reply_('ok'); // ô bẫy bot: người thật không thấy ô này
  const phone = String(p.phone || '').replace(/\D/g, '');
  if (!PHONE_RE.test(phone)) return reply_('invalid');

  // Cùng một số gửi lại trong 10 phút thì bỏ qua (chống bấm nhiều lần / spam)
  const cache = CacheService.getScriptCache();
  if (cache.get('p' + phone)) return reply_('ok');
  cache.put('p' + phone, '1', 600);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([
      Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm:ss'),
      text_(p.name, 100),
      "'" + phone.replace(/^84/, '0'),
      text_(p.need, 60),
      text_(p.note, 1000),
      text_(p.source, 30),
      text_(p.page, 300),
      'Mới',
    ]);
  } finally {
    lock.releaseLock();
  }
  return reply_('ok');
}

function doGet() {
  return reply_('trelliavn.com form endpoint dang hoat dong');
}

function sheet_() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#1F2B22').setFontColor('#D2B888');
    sh.setFrozenRows(1);
    sh.setName('Khách hàng');
  }
  return sh;
}

// Cắt độ dài và chặn công thức (=, +, -, @) để chữ khách nhập không chạy như lệnh trong Sheet
function text_(v, max) {
  const s = String(v || '').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply_(msg) {
  return ContentService.createTextOutput(msg);
}

// Chạy tay 1 lần trong trình soạn thảo để cấp quyền và tạo dòng tiêu đề
function setup() {
  sheet_();
}
