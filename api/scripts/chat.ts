import 'dotenv/config';
import { stdin, stdout } from 'node:process';

const message = process.argv.slice(2).join(' ') || 'vegetarian tacos for 4 under $30';
if (!process.env.API_URL) {
  stdout.write(`Set API_URL and send this message to POST /assistant/chat: ${message}\n`);
  stdin.resume();
} else {
  stdout.write('CLI chat requires a cartId argument and is intended for local iteration.\n');
}
