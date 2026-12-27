import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { createRoom, pultUrl, socketUrl } from '../../api/client.js';

export function useRoom({ onInput, onLost }) {
  const socket = useRef(null);
  const handlers = useRef({ onInput, onLost });
  handlers.current = { onInput, onLost };
  const [room, setRoom] = useState(null);
  const [pilots, setPilots] = useState([false, false]);
  const [error, setError] = useState(false);

  const open = useCallback(async () => {
    try {
      const { code, host_token: token } = await createRoom();
      const url = await pultUrl(code);
      const qr = await QRCode.toDataURL(url, { margin: 1, width: 220 });
      const ws = new WebSocket(socketUrl(`/ws/rooms/${code}?role=host&token=${encodeURIComponent(token)}`));
      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'input') handlers.current.onInput(message.team, message);
        if (message.type === 'pilot') {
          setPilots((list) => list.map((v, i) => (i === message.team ? message.connected : v)));
          if (!message.connected) { handlers.current.onInput(message.team, { t: 0, s: 0, b: false }); handlers.current.onLost(message.team); }
        }
      };
      ws.onclose = () => { setRoom(null); setPilots([false, false]); };
      socket.current = ws;
      setRoom({ code, url, qr });
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  const send = useCallback((data) => {
    if (socket.current?.readyState === 1) socket.current.send(JSON.stringify(data));
  }, []);

  useEffect(() => () => { if (socket.current) { socket.current.onclose = null; socket.current.close(); } }, []);

  return { room, pilots, error, open, send };
}
