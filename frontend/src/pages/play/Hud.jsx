import { TEAMS } from '../../game/config.js';
import { t } from '../../texts.js';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Hud({ hud, names }) {
  const special = hud?.phase === 'special';
  const max = special ? 5 : 10;
  const done = [0, 1].map((i) => !!hud && hud.status !== 'idle' && hud.left[i] === 0);
  let phase = t('hud.main');
  if (hud?.phase === 'overtime') phase = t('hud.overtime', { n: hud.round });
  if (special) {
    if (done[0] && done[1]) phase = t('hud.both');
    else if (done[0] || done[1]) phase = t('hud.hunt', { team: names[done[0] ? 0 : 1] });
    else phase = t('hud.special', { n: hud.round });
  }
  const team = (i) => (
    <div className={`team t${i}`}>
      <div className="score">{hud?.score[i] ?? 0}</div>
      <div className="who">
        <div className="name">{names[i]}</div>
        <div className="tray">
          {Array.from({ length: max }, (_, k) => <i key={k} className={hud && hud.status !== 'idle' && k < max - hud.left[i] ? 'on' : ''} style={{ '--c': TEAMS[i].color }} />)}
        </div>
        <div className="nitro"><b style={{ transform: `scaleX(${hud?.energy[i] ?? 1})` }} /></div>
      </div>
    </div>
  );
  return (
    <header className="hud">
      {team(0)}
      <div className="center">
        <div className={`timer${hud?.low ? ' low' : ''}`}>{clock(hud?.time ?? 60)}</div>
        <div className="phase">{phase}</div>
      </div>
      {team(1)}
    </header>
  );
}
