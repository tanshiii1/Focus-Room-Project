import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:4000');

function App() {
  const [status, setStatus] = useState('unknown');

  useEffect(() => {
    socket.on('status-update', (data) => {
      setStatus(data.status);
    });

    return () => {
      socket.off('status-update');
    };
  }, []);

  const toggleStatus = () => {
    socket.emit('status-change', { status: 'focusing' });
  };

  return (
    <div>
      <h1>Status: {status}</h1>
      <button onClick={toggleStatus}>Toggle My Status</button>
    </div>
  );
}

export default App;