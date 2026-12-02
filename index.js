
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  Browsers
} from '@whiskeysockets/baileys';

import qrcode from 'qrcode-terminal';
import pino from 'pino';

const SESSION_DIR = './session';
const logger = pino({ level: 'silent' });

let reconnecting = false;

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState(SESSION_DIR);

  const sock = makeWASocket({
    auth: state,
    logger,
    browser: Browsers.macOS('Desktop'),
    markOnlineOnConnect: false,
    syncFullHistory: false
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n================================');
      console.log('SCAN THIS WHATSAPP QR CODE');
      console.log('WhatsApp > Linked Devices > Link a Device');
      console.log('================================\n');

      qrcode.generate(qr, { small: true });
    }

    if (connection === 'connecting') {
      console.log('Connecting to WhatsApp...');
    }

    if (connection === 'open') {
      console.log('✅ WhatsApp Connected Successfully!');
      reconnecting = false;
    }

    if (connection === 'close' && !reconnecting) {
      const statusCode =
        lastDisconnect?.error?.output?.statusCode;

      console.log('WhatsApp connection closed:', statusCode);

      if (statusCode === DisconnectReason.loggedOut) {
        console.log('❌ Logged out. Delete session and scan QR again.');
        return;
      }

      reconnecting = true;
      console.log('Reconnecting in 5 seconds...');

      setTimeout(() => {
        reconnecting = false;
        startBot().catch(console.error);
      }, 5000);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const jid = msg.key.remoteJid;

      if (!jid || jid === 'status@broadcast' || jid.endsWith('@g.us')) {
        continue;
      }

      const text =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        msg.message.imageMessage?.caption ||
        msg.message.videoMessage?.caption ||
        '';

      if (text.trim().toLowerCase() === 'hi') {
        try {
          await sock.sendMessage(jid, { text: 'Hi' });
          console.log(`Replied Hi to ${jid}`);
        } catch (error) {
          console.error('Reply error:', error);
        }
      }
    }
  });
}

startBot().catch((error) => {
  console.error('Bot startup error:', error);
  process.exit(1);
});
