const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const rooms = {};

const SEAT_POSITIONS = [
  { x: 20, y: 30 }, { x: 50, y: 30 }, { x: 80, y: 30 },
  { x: 20, y: 70 }, { x: 50, y: 70 }, { x: 80, y: 70 },
];

io.on('connection', (socket) => {
  console.log('a user connected:', socket.id);

  socket.on('join-room', ({ roomCode, name }) => {
    socket.join(roomCode);
    socket.data.roomCode = roomCode;
    socket.data.name = name;

    if (!rooms[roomCode]) rooms[roomCode] = [];

    const seatIndex = rooms[roomCode].length % SEAT_POSITIONS.length;
    const member = {
      id: socket.id,
      name,
      status: 'unknown',
      seat: SEAT_POSITIONS[seatIndex],
      goal: null,
      sessionEndsAt: null,
      lastCheckIn: null,
    };
    rooms[roomCode].push(member);

    io.to(roomCode).emit('room-members', rooms[roomCode]);
    console.log(`${name} joined room ${roomCode}`);
  });

  socket.on('start-session', ({ roomCode, goal, durationMinutes }) => {
    const room = rooms[roomCode];
    if (!room) return;
    const member = room.find((m) => m.id === socket.id);
    if (member) {
      member.status = 'focusing';
      member.goal = goal;
      member.sessionEndsAt = Date.now() + durationMinutes * 60 * 1000;
      member.lastCheckIn = null;
    }
    io.to(roomCode).emit('room-members', room);
  });

  socket.on('check-in', ({ roomCode, result }) => {
    const room = rooms[roomCode];
    if (!room) return;
    const member = room.find((m) => m.id === socket.id);
    if (member) {
      member.status = 'break';
      member.lastCheckIn = { goal: member.goal, result };
      member.goal = null;
      member.sessionEndsAt = null;
    }
    io.to(roomCode).emit('room-members', room);
  });

  socket.on('send-message', ({ roomCode, text }) => {
    const name = socket.data.name || 'Unknown';
    const message = { id: Date.now(), name, text, sentAt: Date.now() };
    io.to(roomCode).emit('new-message', message);
    console.log(`${name} in ${roomCode}: ${text}`);
  });

  socket.on('disconnect', () => {
    const { roomCode } = socket.data;
    if (roomCode && rooms[roomCode]) {
      rooms[roomCode] = rooms[roomCode].filter((m) => m.id !== socket.id);
      io.to(roomCode).emit('room-members', rooms[roomCode]);
    }
    console.log('a user disconnected:', socket.id);
  });
});

server.listen(4000, () => {
  console.log('Server running on http://localhost:4000');
});