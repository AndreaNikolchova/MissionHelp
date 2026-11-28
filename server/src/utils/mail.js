import nodemailer from 'nodemailer';

let transporterPromise = null;

async function getTransporter() {
  if (transporterPromise) return transporterPromise;

  transporterPromise = (async () => {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host && user && pass) {
      const cleanPass = String(pass).replace(/\s+/g, ''); // Gmail app passwords често са с интервали
      const isGmail = /gmail\.com$/i.test(host) || /@gmail\.com$/i.test(user);
      if (isGmail) {
        return nodemailer.createTransport({
          service: 'gmail',
          auth: { user, pass: cleanPass },
        });
      }
      return nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user, pass: cleanPass },
      });
    }

    // Dev fallback — Ethereal preview inbox (без реални SMTP данни)
    const test = await nodemailer.createTestAccount();
    console.log('📧 SMTP не е настроен — ползвам Ethereal test inbox за имейли.');
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: test.user, pass: test.pass },
    });
  })();

  return transporterPromise;
}

function welcomeHtml({ firstName, role }) {
  const roleLabel = role === 'elderly' ? 'човек, който търси помощ' : 'доброволец';
  return `
<!DOCTYPE html>
<html lang="bg">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f7f6f2;font-family:Segoe UI,Arial,sans-serif;color:#1d445d;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e3e1db;">
        <tr>
          <td style="background:linear-gradient(135deg,#1d445d,#153447);padding:28px 32px;color:#fff;">
            <div style="font-size:22px;font-weight:800;">Мисия: Подкрепа</div>
            <div style="opacity:.85;margin-top:6px;font-size:14px;">Добре дошли в общността</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <h1 style="margin:0 0 12px;font-size:22px;color:#1d445d;">Благодарим ти, ${escapeHtml(firstName)}!</h1>
            <p style="margin:0 0 14px;line-height:1.55;color:#4a5560;">
              Профилът ти като <strong>${roleLabel}</strong> е създаден успешно.
              Радваме се, че си с нас.
            </p>
            <p style="margin:0 0 18px;line-height:1.55;color:#4a5560;">
              Заедно правим деня на възрастните хора по-лек — с превоз, покупки, компания и грижа.
            </p>
            <a href="${escapeHtml(process.env.APP_URL || 'http://localhost:5173')}/dashboard"
               style="display:inline-block;background:#e87d5d;color:#fff;text-decoration:none;font-weight:700;
                      padding:12px 20px;border-radius:12px;">
              Към профила
            </a>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 32px 24px;font-size:12px;color:#8a939c;border-top:1px solid #eee;">
            © Мисия: Подкрепа — това е автоматично съобщение.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function mailIdentity() {
  const smtpUser = process.env.SMTP_USER;
  const from =
    process.env.MAIL_FROM ||
    (smtpUser ? `"Мисия: Подкрепа" <${smtpUser}>` : '"Мисия: Подкрепа" <noreply@localhost>');
  return { smtpUser, from, appUrl: process.env.APP_URL || 'http://localhost:5173' };
}

async function sendMailSafe({ to, subject, text, html, label }) {
  try {
    const transporter = await getTransporter();
    const { smtpUser, from } = mailIdentity();
    const info = await transporter.sendMail({
      from,
      replyTo: smtpUser || undefined,
      to,
      subject,
      text,
      html,
      headers: {
        'X-Auto-Response-Suppress': 'OOF, AutoReply',
        Precedence: 'bulk',
      },
    });
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) console.log(`📧 ${label} preview: ${preview}`);
    else console.log(`📧 ${label} изпратен до ${to}`);
    return { ok: true, preview };
  } catch (err) {
    console.error(`📧 Неуспешно изпращане (${label}):`, err.message);
    return { ok: false, error: err.message };
  }
}

function verifiedHtml({ firstName, appUrl }) {
  return `
<!DOCTYPE html>
<html lang="bg">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f7f6f2;font-family:Segoe UI,Arial,sans-serif;color:#1d445d;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e3e1db;">
        <tr>
          <td style="background:linear-gradient(135deg,#2f7f78,#3b968e);padding:28px 32px;color:#fff;">
            <div style="font-size:22px;font-weight:800;">Мисия: Подкрепа</div>
            <div style="opacity:.9;margin-top:6px;font-size:14px;">Верификацията е успешна</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <h1 style="margin:0 0 12px;font-size:22px;color:#1d445d;">Профилът ти е готов, ${escapeHtml(firstName)}!</h1>
            <p style="margin:0 0 14px;line-height:1.55;color:#4a5560;">
              Верификацията премина успешно. Вече можеш да кандидатстваш и за чувствителни задачи —
              превоз, покупки и почистване.
            </p>
            <a href="${escapeHtml(appUrl)}/events"
               style="display:inline-block;background:#e87d5d;color:#fff;text-decoration:none;font-weight:700;
                      padding:12px 20px;border-radius:12px;">
              Виж заявките
            </a>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 32px 24px;font-size:12px;color:#8a939c;border-top:1px solid #eee;">
            © Мисия: Подкрепа — това е автоматично съобщение.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/**
 * Благодарствен имейл след регистрация.
 */
export async function sendWelcomeEmail(user) {
  const firstName = user.firstName || user.name?.split(' ')[0] || 'приятелю';
  const { appUrl } = mailIdentity();
  return sendMailSafe({
    to: user.email,
    subject: 'Добре дошли в Мисия: Подкрепа',
    text:
      `Здравей, ${firstName}!\n\n` +
      `Благодарим ти, че се регистрира в Мисия: Подкрепа. Профилът ти е създаден успешно.\n` +
      `Влез тук: ${appUrl}/dashboard\n\n` +
      `С уважение,\nЕкипът на Мисия: Подкрепа`,
    html: welcomeHtml({ firstName, role: user.role }),
    label: 'Welcome email',
  });
}

/**
 * Имейл при успешна верификация (авто или от админ).
 */
export async function sendVerifiedEmail(user) {
  const firstName = user.firstName || user.name?.split(' ')[0] || 'приятелю';
  const { appUrl } = mailIdentity();
  return sendMailSafe({
    to: user.email,
    subject: 'Профилът ти е верифициран — Мисия: Подкрепа',
    text:
      `Здравей, ${firstName}!\n\n` +
      `Верификацията е успешна. Профилът ти е готов и можеш да кандидатстваш ` +
      `и за чувствителни задачи (превоз, покупки, почистване).\n` +
      `Заявки: ${appUrl}/events\n\n` +
      `С уважение,\nЕкипът на Мисия: Подкрепа`,
    html: verifiedHtml({ firstName, appUrl }),
    label: 'Verified email',
  });
}
