import { useCallback, useEffect, useState } from 'react';
import { t } from '../../texts.js';
import { storage } from '../../api/storage.js';
import { saveMatch } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Joystick from '../../components/Joystick.jsx';
import Hud from './Hud.jsx';
import SetupDialog from './SetupDialog.jsx';
import { useSession } from './useSession.js';
import { useRoom } from './useRoom.js';

const DEFAULTS = { mode: 'easy', color: '0', name1: '', name2: '' };
const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

export default function PlayPage() {
  const [settings, setSettings] = useState(() => ({ ...DEFAULTS, ...storage.get('arena.settings', {}) }));
  const [dialog, setDialog] = useState('setup'); // setup | pause | confirm | lost | over | null
  const [match, setMatch] = useState({ custom: ['', ''], botTeam: -1 });
  const [confirm, setConfirm] = useState(null);
  const [lost, setLost] = useState(0);
  const [result, setResult] = useState(null);

  const teamName = (i) => t(i ? 'team.yellow' : 'team.red');
  const names = [0, 1].map((i) => {
    if (match.botTeam === i) return `${t('player.bot')} (${teamName(i)})`;
    if (match.custom[i]) return match.custom[i];
    return match.botTeam >= 0 ? `${t('player.you')} (${teamName(i)})` : teamName(i);
  });

  const onOver = useCallback((snapshot) => {
    setResult(snapshot);
    setDialog('over');
  }, []);
  const { canvas, overlay, stage, session, hud, failed } = useSession(onOver);

  useEffect(() => {
    if (!result) return;
    saveMatch({ at: new Date().toISOString(), red: names[0], yellow: names[1], red_score: result.score[0], yellow_score: result.score[1], winner: result.result.winner, reason: result.result.reason });
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  const running = hud && (hud.status === 'playing' || hud.status === 'countdown');
  const openDialog = useCallback((kind) => { session.current?.setPaused(true); setDialog(kind); }, [session]);
  const resume = () => { session.current.setPaused(false); setDialog(null); };

  const room = useRoom({
    onInput: (team, input) => session.current?.input.setRemote(team, { t: input.t, s: input.s, b: input.b }),
    onLost: (team) => { if (running) { setLost(team); openDialog('lost'); } },
  });

  useEffect(() => {
    room.send({ type: 'state', status: hud?.status, time: hud?.time, score: hud?.score });
  }, [hud?.status, hud?.time, hud?.score?.[0], hud?.score?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    storage.set('arena.settings', settings);
    const mine = settings.color === 'referee' ? (Math.random() < 0.5 ? 0 : 1) : Number(settings.color);
    const bot = settings.mode === 'duo' ? -1 : 1 - mine;
    const custom = ['', ''];
    custom[mine] = settings.name1.trim();
    if (bot < 0) custom[1 - mine] = settings.name2.trim();
    setMatch({ custom, botTeam: bot });
    setResult(null);
    setDialog(null);
    session.current.start({ botTeam: bot, level: bot >= 0 ? settings.mode : 'easy' });
  };
  const toSetup = () => { session.current.reset(); setResult(null); setDialog('setup'); };
  const ask = (text, action) => { setConfirm({ text, action }); setDialog('confirm'); };

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (dialog === 'pause') resume();
        else if (!dialog && running) openDialog('pause');
      } else if (e.code === 'KeyC') session.current?.nextView();
      else if (e.code === 'KeyM') session.current?.toggleSound();
    };
    const onHide = () => { if (!dialog && running) openDialog('pause'); };
    const onVisibility = () => { if (document.hidden) onHide(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', onHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  });

  const sticks = isTouch() ? [0, 1].filter((i) => i !== match.botTeam && !room.pilots[i]) : [];
  const blur = (fn) => (e) => { e.currentTarget.blur(); fn(); };

  return (
    <div className={`play${sticks.length ? ' touch' : ''}`}>
      <Hud hud={hud} names={names} />
      <div className="toolbar">
        <button type="button" onClick={blur(() => running && openDialog('pause'))}>❚❚ {t('btn.pause')}</button>
        <button type="button" onClick={blur(() => session.current?.nextView())}>{t('btn.camera')}</button>
        <button type="button" onClick={blur(() => session.current?.toggleSound())}>{t('btn.sound')}</button>
      </div>
      <div className="stage" ref={stage}>
        <canvas ref={canvas} />
        <canvas ref={overlay} className="fx" />
      </div>
      {sticks.map((i) => <Joystick key={i} team={i} nitroLabel="⚡" onChange={(v) => session.current?.input.setStick(i, v)} />)}

      {failed && <Modal title="WebGL"><p>{t('webgl.off')}</p></Modal>}
      {!failed && dialog === 'setup' && <SetupDialog settings={settings} onChange={setSettings} onStart={start} room={room} />}
      {dialog === 'pause' && (
        <Modal title={t('pause.title')} actions={[
          { label: t('pause.resume'), primary: true, onClick: resume },
          { label: t('pause.restart'), onClick: () => ask(t('confirm.lose'), start) },
          { label: t('pause.menu'), onClick: () => ask(t('confirm.lose'), toSetup) },
          ...[0, 1].map((i) => ({ label: t('pause.broke', { team: names[i] }), danger: true, onClick: () => ask(t('confirm.broke', { team: names[i] }), () => { resume(); session.current.game.technicalLoss(i); }) })),
        ]}><p>{t('pause.text')}</p></Modal>
      )}
      {dialog === 'confirm' && (
        <Modal title={t('confirm.title')} actions={[{ label: t('confirm.no'), primary: true, onClick: () => setDialog('pause') }, { label: t('confirm.yes'), danger: true, onClick: confirm.action }]}>
          <p>{confirm.text}</p>
        </Modal>
      )}
      {dialog === 'lost' && (
        <Modal title={t('phone.lost')} actions={[
          { label: t('phone.lostWait'), primary: true, onClick: () => setDialog('pause') },
          { label: t('phone.lostLoss'), danger: true, onClick: () => { resume(); session.current.game.technicalLoss(lost); } },
        ]}><p>{t('phone.lostText', { team: names[lost] })}</p></Modal>
      )}
      {dialog === 'over' && result && (
        <Modal title={t('over.winner', { name: names[result.result.winner] })} tone={`c${result.result.winner}`} actions={[
          { label: t('over.again'), primary: true, onClick: start },
          { label: t('over.setup'), onClick: toSetup },
        ]}>
          <div className="bigscore"><span className="c0">{result.score[0]}</span> : <span className="c1">{result.score[1]}</span></div>
          <p>{t(`reason.${result.result.reason}`)}.</p>
          <details>
            <summary>{t('over.log')}</summary>
            <table><tbody>{result.log.map((row, k) => (
              <tr key={k}><td>{row.at} с</td><td>{t(row.key, { n: row.n, team: row.team === undefined ? '' : names[row.team] })}</td></tr>
            ))}</tbody></table>
          </details>
        </Modal>
      )}
    </div>
  );
}
