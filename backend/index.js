const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

io.on('connection', (socket) => {
  console.log('a user connected:', socket.id);

  socket.on('status-change', (data) => {
    console.log('status changed:', data);
    io.emit('status-update', data);
  });

  socket.on('disconnect', () => {
    console.log('a user disconnected:', socket.id);
  });
});

server.listen(4000, () => {
  console.log('Server running on http://localhost:4000');
});