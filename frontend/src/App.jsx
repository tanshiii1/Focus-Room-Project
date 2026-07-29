import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import roomBg from './assets/room-bg.jpg';

const socket = io('http://localhost:4000');

function App() {
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [joined, setJoined] = useState(false);
  const [members, setMembers] = useState([]);
  const [goalInput, setGoalInput] = useState('');
  const [now, setNow] = useState(Date.now());
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    socket.on('room-members', (memberList) => {
      setMembers(memberList);
    });
    socket.on('new-message', (message) => {
      setMessages((prev) => [...prev, message]);
    });
    return () => {
      socket.off('room-members');
      socket.off('new-message');
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const me = members.find((m) => m.id === socket.id);

  useEffect(() => {
    if (me?.sessionEndsAt && me.sessionEndsAt - now <= 0 && !showCheckIn) {
      setShowCheckIn(true);
    }
  }, [now, me, showCheckIn]);

  const joinRoom = () => {
    if (roomCode.trim() === '' || name.trim() === '') return;
    socket.emit('join-room', { roomCode, name });
    setJoined(true);
  };

  const startSession = () => {
    if (goalInput.trim() === '') return;
    socket.emit('start-session', { roomCode, goal: goalInput, durationMinutes: 1 });
    setGoalInput('');
  };

  const submitCheckIn = (result) => {
    socket.emit('check-in', { roomCode, result });
    setShowCheckIn(false);
  };

  const sendMessage = () => {
    if (chatInput.trim() === '') return;
    socket.emit('send-message', { roomCode, text: chatInput });
    setChatInput('');
  };

  const getRemaining = (member) => {
    if (!member.sessionEndsAt) return null;
    const diffMs = member.sessionEndsAt - now;
    if (diffMs <= 0) return 'Time up';
    const mins = Math.floor(diffMs / 60000);
    const secs = Math.floor((diffMs % 60000) / 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!joined) {
    return (
      <div>
        <h1>Join a room</h1>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        <input value={roomCode} onChange={(e) => setRoomCode(e.target.value)} placeholder="Room code" />
        <button onClick={joinRoom}>Join Room</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: '20px' }}>
      <div>
        <h1>Room: {roomCode}</h1>

        <div style={{ marginBottom: '10px' }}>
          <input
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder="What are you working on?"
          />
          <button onClick={startSession}>Start 1 min Session (test)</button>
        </div>

        {showCheckIn && (
          <div style={{ border: '2px solid red', padding: '10px', marginBottom: '10px' }}>
            <p>Did you finish: "{me?.goal}"?</p>
            <button onClick={() => submitCheckIn('done')}>Done</button>
            <button onClick={() => submitCheckIn('partial')}>Partial</button>
            <button onClick={() => submitCheckIn('not_done')}>Not done</button>
          </div>
        )}

        <div
          style={{
            position: 'relative',
            width: '600px',
            height: '400px',
            backgroundImage: `url(${roomBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            border: '2px solid #333',
          }}
        >
          {members.map((m) => (
            <div
              key={m.id}
              style={{
                position: 'absolute',
                left: `${m.seat.x}%`,
                top: `${m.seat.y}%`,
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: m.status === 'focusing' ? '#4caf50' : '#999',
                  margin: '0 auto',
                }}
              />
              <div style={{ fontSize: '12px' }}>{m.name}</div>
              {m.goal && <div style={{ fontSize: '10px' }}>🎯 {m.goal}</div>}
              {getRemaining(m) && (
                <div style={{ fontSize: '10px', color: '#c0392b' }}>{getRemaining(m)}</div>
              )}
              {m.lastCheckIn && (
                <div style={{ fontSize: '10px' }}>✅ last: {m.lastCheckIn.result}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div style={{ width: '250px', border: '1px solid #ccc', padding: '10px' }}>
        <h3>Chat</h3>
        <div style={{ height: '300px', overflowY: 'auto', marginBottom: '10px' }}>
          {messages.map((m) => (
            <div key={m.id} style={{ fontSize: '13px', marginBottom: '4px' }}>
              <strong>{m.name}:</strong> {m.text}
            </div>
          ))}
        </div>
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type a message..."
          style={{ width: '100%' }}
        />
        <button onClick={sendMessage} style={{ marginTop: '5px' }}>Send</button>
      </div>
    </div>
  );
}

export default App;