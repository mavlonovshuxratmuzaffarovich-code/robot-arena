import Modal from '../../components/Modal.jsx';
import { t } from '../../texts.js';

const MODES = ['duo', 'easy', 'medium', 'hard'];
const COLORS = [['0', 'team.red'], ['1', 'team.yellow'], ['referee', 'setup.referee']];

function Segment({ label, value, options, onPick }) {
  return (
    <div className="opt">
      <span>{label}</span>
      <div className="seg">
        {options.map(([v, text]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>{text}</button>)}
      </div>
    </div>
  );
}

export default function SetupDialog({ settings, onChange, onStart, room }) {
  const set = (key) => (value) => onChange({ ...settings, [key]: value });
  const duo = settings.mode === 'duo';
  return (
    <Modal title={t('setup.title')} actions={[{ label: t('setup.start'), primary: true, onClick: onStart }]}>
      <Segment label={t('setup.mode')} value={settings.mode} onPick={set('mode')} options={MODES.map((m) => [m, t(`mode.${m}`)])} />
      <Segment label={t('setup.color')} value={settings.color} onPick={set('color')} options={COLORS.map(([v, k]) => [v, t(k)])} />
      <div className="names">
        <input maxLength={18} placeholder={t('setup.name1')} value={settings.name1} onChange={(e) => set('name1')(e.target.value)} />
        <input maxLength={18} placeholder={t('setup.name2')} value={settings.name2} disabled={!duo} onChange={(e) => set('name2')(e.target.value)} />
      </div>
      <p className="keys">{t('setup.keys1')}<br />{t('setup.keys2')}</p>
      <details className="phone">
        <summary>{t('phone.title')}</summary>
        {room.room ? (
          <div className="room">
            <img src={room.room.qr} alt="QR" />
            <div>
              <p>{t('phone.code')}: <b>{room.room.code}</b></p>
              <p className="url">{room.room.url}</p>
              {[0, 1].map((i) => <p key={i} className={`c${i}`}>{t(i ? 'team.yellow' : 'team.red')}: {t(room.pilots[i] ? 'phone.ready' : 'phone.wait')}</p>)}
              <p>{t('phone.hint')}</p>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="btn" onClick={room.open}>{t('phone.connect')}</button>
            {room.error && <p className="warn">{t('phone.offline')}</p>}
          </>
        )}
      </details>
    </Modal>
  );
}
