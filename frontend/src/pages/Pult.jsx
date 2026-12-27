import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Joystick from '../components/Joystick.jsx';
import { t } from '../texts.js';
import { socketUrl } from '../api/client.js';

export default function Pult() {
  const [params] = useSearchParams();
  const [code, setCode] = useState((params.get('room') || '').toUpperCase());
  const [team, setTeam] = useState(0);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState('');
  const [match, setMatch] = useState(null);
  const socket = useRef(null);
  const input = useRef({ t: 0, s: 0, b: false });

  const leave = useCallback(() => {
    if (socket.current) { socket.current.onclose = null; socket.current.close(); socket.current = null; }
    input.current = { t: 0, s: 0, b: false };
    setJoined(false);
    setMatch(null);
  }, []);
  useEffect(() => leave, [leave]);

  const join = () => {
    setError('');
    let ws;
    try {
      ws = new WebSocket(socketUrl(`/ws/rooms/${encodeURIComponent(code)}?role=pilot&team=${team}`));
    } catch {
      setError(t('pult.err.other'));
      return;
    }
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'joined') setJoined(true);
      if (message.type === 'state') setMatch(message);
    };
    ws.onclose = (event) => {
      leave();
      setError(t([4004, 4009].includes(event.code) ? `pult.err.${event.code}` : 'pult.err.other'));
    };
    socket.current = ws;
  };

  // 30 раз в секунду
  useEffect(() => {
    if (!joined) return undefined;
    const timer = setInterval(() => {
      if (socket.current?.readyState === 1) socket.current.send(JSON.stringify({ type: 'input', ...input.current }));
    }, 33);
    return () => clearInterval(timer);
  }, [joined]);

  if (!joined) {
    return (
      <div className="wrap narrow">
        <h1>{t('pult.title')}</h1>
        <label>{t('pult.code')}<input className="code" value={code} maxLength={6} autoCapitalize="characters" onChange={(e) => setCode(e.target.value.toUpperCase())} /></label>
        <div className="opt"><span>{t('pult.team')}</span><div className="seg">
          {['team.red', 'team.yellow'].map((key, i) => <button key={key} type="button" aria-pressed={team === i} onClick={() => setTeam(i)}>{t(key)}</button>)}
        </div></div>
        <button type="button" className="btn primary" disabled={code.length < 4} onClick={join}>{t('pult.join')}</button>
        {error && <p className="warn">{error}</p>}
      </div>
    );
  }
  return (
    <div className={`remote r${team}`}>
      <div className="remote-info">
        <h1 className={`c${team}`}>{t(team ? 'team.yellow' : 'team.red')}</h1>
        {match?.score ? <p className="bigscore">{match.score[team]}<small> · {match.time} с</small></p> : <p>{t('pult.wait')}</p>}
        <button type="button" className="btn" onClick={leave}>{t('pult.leave')}</button>
      </div>
      <Joystick team={team} nitroLabel={t('pult.nitro')} onChange={(v) => { input.current = v; }} />
    </div>
  );
}
