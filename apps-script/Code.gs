/**
 * Baraka gilam yuvish — saytdan zakaz qabul qilish.
 * Sayt formasi shu dasturga yuboradi -> Telegram guruhga xabar + Google Sheets'ga yozuv.
 * Sozlash: Loyiha sozlamalari -> Script properties:
 *   TG_TOKEN  = BotFather bergan token (faqat shu yerda saqlanadi, saytda emas)
 *   TG_CHAT   = operatorlar guruhining chat ID'si (chatIdniTop() bilan topiladi)
 */

function doPost(e) {
  var p = (e && e.parameter) || {};
  // oddiy spam himoyasi: bo'sh "website" maydoni (bot to'ldiradi, odam ko'rmaydi)
  if (p.website) return javob_({ ok: true });
  var ism = toza_(p.ism, 60), tel = toza_(p.tel, 30), manzil = toza_(p.manzil, 150),
      izoh = toza_(p.izoh, 300), hisob = toza_(p.hisob, 80);
  if (!ism || !/\d{7,}/.test(tel.replace(/\D/g, ''))) return javob_({ ok: false, xato: 'ism va telefon kerak' });

  var vaqt = Utilities.formatDate(new Date(), 'Asia/Tashkent', 'dd.MM.yyyy HH:mm');
  jadvalgaYoz_([vaqt, ism, tel, manzil, izoh, hisob, 'Sayt']);

  var matn = '🆕 Saytdan zakaz (Baraka)\n' +
    '👤 ' + ism + '\n📞 ' + tel +
    (manzil ? '\n📍 ' + manzil : '') +
    (izoh ? '\n📝 ' + izoh : '') +
    (hisob ? '\n🧮 ' + hisob : '') +
    '\n🕒 ' + vaqt;
  telegramga_(matn);
  return javob_({ ok: true });
}

function doGet() { return javob_({ ok: true, xizmat: 'Baraka zakaz qabul qilish' }); }

function telegramga_(matn) {
  var pr = PropertiesService.getScriptProperties();
  var token = pr.getProperty('TG_TOKEN'), chat = pr.getProperty('TG_CHAT');
  if (!token || !chat) return;
  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chat, text: matn })
  });
}

function jadvalgaYoz_(qator) {
  var pr = PropertiesService.getScriptProperties();
  var id = pr.getProperty('SHEET_ID'), ss;
  if (id) { ss = SpreadsheetApp.openById(id); }
  else {
    ss = SpreadsheetApp.create('Baraka — saytdan zakazlar');
    ss.getSheets()[0].appendRow(['Vaqt', 'Ism', 'Telefon', 'Manzil', 'Izoh', 'Kalkulyator', 'Manba']);
    pr.setProperty('SHEET_ID', ss.getId());
  }
  ss.getSheets()[0].appendRow(qator);
}

function toza_(v, n) { return String(v || '').replace(/[<>]/g, '').trim().slice(0, n); }
function javob_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Bot guruhga qo'shilgach, guruhda biror xabar yozing, keyin shu funksiyani ishga tushiring.
 *  Guruh ID'sini topib TG_CHAT ga o'zi yozadi. */
function chatIdniTop() {
  var token = PropertiesService.getScriptProperties().getProperty('TG_TOKEN');
  var me = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getMe').getContentText());
  var r = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates').getContentText());
  var guruh = null, korildi = [];
  (r.result || []).forEach(function (u) {
    var m = u.message || u.my_chat_member || u.channel_post || u.chat_member;
    if (m && m.chat) {
      korildi.push(m.chat.type + ': ' + (m.chat.title || m.chat.first_name || ''));
      if (m.chat.type === 'group' || m.chat.type === 'supergroup' || m.chat.type === 'channel') guruh = m.chat;
    }
  });
  Logger.log('Bot: @' + (me.result && me.result.username) + ' | yangilanishlar: ' + (r.result || []).length + ' | ' + korildi.join(' ; '));
  if (guruh) { PropertiesService.getScriptProperties().setProperty('TG_CHAT', String(guruh.id)); Logger.log('Topildi: ' + guruh.title + ' (' + guruh.type + ')'); }
  else Logger.log('Guruh topilmadi: botni guruhga admin qilib qo\'shing, guruhda xabar yozing va qayta ishga tushiring.');
}

/** Sinov: guruhga sinov xabari yuboradi va jadvalni yaratadi. */
function sinov() {
  jadvalgaYoz_([Utilities.formatDate(new Date(), 'Asia/Tashkent', 'dd.MM.yyyy HH:mm'), 'SINOV', '-', '-', 'Sinov xabari', '', 'Sinov']);
  telegramga_('✅ Sinov: sayt zakazlari shu guruhga keladi.');
}
