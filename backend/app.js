require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 5500;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Serve frontend static files (absolute path)
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// İletişim formu endpoint
app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, message: 'Tüm alanlar zorunlu.' });
  }
  // Eğer SMTP ayarları tanımlı değilse, kullanıcıya bilgilendirici bir hata dön
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('SMTP config eksik. Lütfen .env içinde SMTP_HOST, SMTP_USER ve SMTP_PASS ayarlarını yapın.');
    // Logu da bırakıyoruz, yine de başarı mesajı vermek istemiyorsak hata dönebiliriz
    return res.status(500).json({ success: false, message: 'E-posta gönderimi yapılandırılmamış. Lütfen yönetici ile iletişime geçin.' });
  }

  // Nodemailer transporter
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  const toAddress = process.env.CONTACT_TO || 'avzoner@gmail.com';
  const fromAddress = process.env.SMTP_SENDER || process.env.SMTP_USER;

  const mailOptions = {
    from: `"${name}" <${fromAddress}>`,
    to: toAddress,
    subject: `Web İletişim Formu: ${name}`,
    text: `Yeni mesaj gönderildi:\n\nGönderen: ${name}\nE-posta: ${email}\n\nMesaj:\n${message}`,
    html: `<p>Yeni mesaj gönderildi:</p><p><strong>Gönderen:</strong> ${name}<br/><strong>E-posta:</strong> ${email}</p><p><strong>Mesaj:</strong><br/>${message.replace(/\n/g,'<br/>')}</p>`
  };

  transporter.sendMail(mailOptions, (err, info) => {
    if (err) {
      console.error('Mail gönderilemedi:', err);
      return res.status(500).json({ success: false, message: 'E-posta gönderimi sırasında hata oluştu.' });
    }
    console.log('Mail gönderildi:', info && info.response ? info.response : info);
    return res.status(200).json({ success: true, message: 'Mesajınız başarıyla iletildi!' });
  });
});

// Fallback to index.html for client-side routing or direct visits
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Backend running: http://localhost:${PORT}`);
});
