const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const PDFDocument = require('pdfkit');
const express = require('express');

// 1. Mini servidor web para que el hosting gratuito no apague el bot
const app = express();
const port = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('¡El bot está funcionando en la nube!'));
app.listen(port, () => console.log(`Servidor web activo en el puerto ${port}`));

// 2. Configuración especial del cliente para servidores sin pantalla (Linux)
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
    console.log('Escaneá este código QR desde los Logs del servidor.');
});

client.on('ready', () => {
    console.log('¡El bot está conectado y listo para trabajar!');
});

client.on('message', async msg => {
    if (msg.hasMedia) {
        const media = await msg.downloadMedia();
        if (media.mimetype.includes('image')) {
            msg.reply('Procesando imagen...');
            try {
                const imagePath = './temp_image.jpg';
                const pdfPath = './output.pdf';
                fs.writeFileSync(imagePath, media.data, 'base64');

                const doc = new PDFDocument({ autoFirstPage: false });
                doc.pipe(fs.createWriteStream(pdfPath));
                const img = doc.openImage(imagePath);
                doc.addPage({ size: [img.width, img.height] });
                doc.image(imagePath, 0, 0);
                doc.end();

                setTimeout(async () => {
                    const pdfMedia = MessageMedia.fromFilePath(pdfPath);
                    await client.sendMessage(msg.from, pdfMedia, { sendMediaAsDocument: true });
                    fs.unlinkSync(imagePath);
                    fs.unlinkSync(pdfPath);
                }, 2000);
            } catch (error) {
                console.error(error);
                msg.reply('Error al convertir la imagen.');
            }
        }
    }
});

client.initialize();