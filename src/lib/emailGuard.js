// Bộ lọc email ở form đăng ký: chặn domain mail tạm và domain gõ nhầm phổ biến.
// Chỉ chạy ở client nên chỉ chặn được người dùng thường; chống bot cần thêm CAPTCHA.

const DISPOSABLE = new Set([
  "10minutemail.com", "10minutemail.net", "tempmail.com", "temp-mail.org",
  "temp-mail.io", "guerrillamail.com", "guerrillamail.net", "sharklasers.com",
  "mailinator.com", "yopmail.com", "yopmail.fr", "trashmail.com",
  "throwawaymail.com", "getnada.com", "nada.email", "dispostable.com",
  "maildrop.cc", "fakeinbox.com", "mohmal.com", "emailondeck.com",
  "mintemail.com", "mytemp.email", "tempail.com", "tmpmail.org",
  "tmpmail.net", "burnermail.io", "moakt.com", "spamgourmet.com",
  "mailnesia.com", "inboxkitten.com", "tempr.email", "discard.email",
  "harakirimail.com", "1secmail.com", "1secmail.net", "emailfake.com",
  "fakemail.net", "tempinbox.com", "mail.tm", "linshiyouxiang.net",
]);

const TYPO = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmail.con": "gmail.com",
  "gmail.co": "gmail.com", "gamil.com": "gmail.com", "gmali.com": "gmail.com",
  "gmail.vn": "gmail.com", "gmaill.com": "gmail.com", "gmail.comm": "gmail.com",
  "yahooo.com": "yahoo.com", "yaho.com": "yahoo.com", "yahoo.con": "yahoo.com",
  "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com",
  "outlok.com": "outlook.com", "outlook.con": "outlook.com",
};

const EMAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

export function checkEmail(raw) {
  const email = (raw || "").trim().toLowerCase();

  if (!EMAIL_RE.test(email)) {
    return { ok: false, message: "Email không hợp lệ." };
  }

  const domain = email.split("@")[1];

  if (DISPOSABLE.has(domain)) {
    return {
      ok: false,
      message: "Không chấp nhận email tạm thời. Hãy dùng email thật của bạn.",
    };
  }

  if (TYPO[domain]) {
    return { ok: false, message: `Bạn có nhầm không? Ý bạn là @${TYPO[domain]}` };
  }

  return { ok: true, email };
}
