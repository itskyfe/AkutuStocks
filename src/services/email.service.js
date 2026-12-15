const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

const sendActivationEmail = async ({ email, name, token }) => {
  const activationUrl = `${process.env.FRONTEND_URL}/aktivasi?token=${encodeURIComponent(token)}`;

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to: [email],
    subject: 'Aktivasi Akun AkutuStocks',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto;">
        <h2>Aktivasi Akun AkutuStocks</h2>
        <p>Halo ${escapeHtml(name)},</p>
        <p>Akun AkutuStocks Anda telah dibuat. Klik tombol berikut untuk membuat password dan mengaktifkan akun.</p>
        <p style="margin: 30px 0;">
          <a href="${activationUrl}" style="background: #2563eb; color: white; padding: 12px 22px; text-decoration: none; border-radius: 8px;">
            Aktifkan Akun
          </a>
        </p>
        <p>Tautan ini hanya dapat digunakan sekali dan berlaku selama 24 jam.</p>
        <p>Jika Anda tidak merasa meminta akun ini, abaikan email ini.</p>
      </div>
    `,
  });

  if (error) {
    console.error('Gagal mengirim email aktivasi:', error);
    const err = new Error('Email aktivasi gagal dikirim');
    err.statusCode = 502;
    throw err;
  }

  return data;
};

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

module.exports = { sendActivationEmail };
