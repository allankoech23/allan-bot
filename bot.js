const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth');
    const sock = makeWASocket({ auth: state });
    sock.ev.on('creds.update', saveCreds);

    const phoneNumber = '254797915793';
    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode(phoneNumber);
                console.log('PAIRING CODE YAKO NI: ' + code);
            } catch (e) { console.log('Error pairing:', e.message); }
        }, 8000);
    }

    sock.ev.on('connection.update', (u) => {
        if (u.connection === 'open') console.log('Bot iko ready!');
        if (u.connection === 'close') start();
    });

    // Hapa tunahesabu mtu ametuma messages ngapi
    const msgCount = new Map();

    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const jid = msg.key.remoteJid;

        const count = msgCount.get(jid) || 0;

        // MESSAGE YA KWANZA TU NDIO INATUMA "I will be back in a minute"
        if (count === 0) {
            await sock.sendPresenceUpdate('recording', jid);
            await new Promise(r => setTimeout(r, 3000));
            await sock.sendMessage(jid, { text: 'I will be back in a minute' });
            await sock.sendPresenceUpdate('paused', jid);
            msgCount.set(jid, 1);
            return;
        }

        // MESSAGE YA 2 HADI YA 5: Onyesha tuh recording 8 sec, usijibu kitu
        if (count >= 1 && count < 5) {
            await sock.sendPresenceUpdate('recording', jid);
            await new Promise(r => setTimeout(r, 8000)); // sekunde 8
            await sock.sendPresenceUpdate('paused', jid); // inapotea tuh
            msgCount.set(jid, count + 1);
            return;
        }

        // Baada ya messages 5, nyamaza kabisa
        return;
    });
}
start();
