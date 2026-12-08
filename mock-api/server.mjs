import { createServer } from 'node:http';
import { criarEstado, rotear, PREFIXO } from './app.mjs';

const PORTA = Number(process.env.PORT ?? 3000);
const estado = criarEstado();

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors).end();
    return;
  }
  let corpo = '';
  req.on('data', (parte) => (corpo += parte));
  req.on('end', () => {
    let json;
    try {
      json = corpo ? JSON.parse(corpo) : undefined;
    } catch {
      res.writeHead(400, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify({ code: 'JSON_INVALIDO', message: 'Corpo da requisição não é um JSON válido.' }));
      return;
    }
    const { status, body } = rotear(estado, req.method, req.url, json);
    setTimeout(() => {
      res.writeHead(status, { ...cors, 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));
    }, 250); // simula a latência do AppServer
    console.log(`${req.method} ${req.url} -> ${status}`);
  });
}).listen(PORTA, () => console.log(`API simulada em http://localhost:${PORTA}${PREFIXO}`));
