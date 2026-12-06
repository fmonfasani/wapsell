import http from 'node:http';

const user = {
  id: 'staff-1',
  nombre: 'QA Owner',
  email: 'qa@example.test',
  rol: 'OWNER',
  empresaNombre: 'Wapsell QA',
  estadoLegajo: 'APROBADO',
  empresaInterna: false,
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1:3999');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (url.pathname === '/__health') {
    response.writeHead(200).end(JSON.stringify({ status: 'ok' }));
    return;
  }

  if (url.pathname === '/auth/me') {
    response.writeHead(200).end(JSON.stringify(user));
    return;
  }

  if (url.pathname === '/messaging/conversations/conv-1/messages') {
    response.writeHead(200).end(JSON.stringify([]));
    return;
  }

  response.writeHead(404).end(JSON.stringify({ message: 'Not found' }));
});

server.listen(3999, '127.0.0.1');
