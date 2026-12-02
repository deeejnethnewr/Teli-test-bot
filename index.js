require('dotenv').config();

const { Telegraf } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN);

bot.start((ctx) => ctx.reply('Bot Online! Send me Hi.'));

bot.hears(/^hi$/i, (ctx) => ctx.reply('Hi'));

bot.on('text', (ctx) => {
    ctx.reply('Send Hi to test this bot.');
});

bot.launch()
    .then(() => console.log('Telegram Bot is Online!'))
    .catch(console.error);

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
