import { useEffect, useState } from 'react';
import { t } from '../texts.js';
import { loadMatches } from '../api/client.js';

export default function History() {
  const [data, setData] = useState({ source: 'local', items: [] });
  useEffect(() => { loadMatches().then(setData); }, []);
  return (
    <div className="wrap">
      <h1>{t('history.title')}</h1>
      <p className="sub">{t(`history.${data.source}`)}</p>
      {data.items.length === 0 ? <p>{t('history.empty')}</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th>{t('history.when')}</th><th>{t('history.score')}</th><th>{t('history.winner')}</th><th>{t('history.reason')}</th></tr></thead>
            <tbody>
              {data.items.map((m, i) => (
                <tr key={m.id ?? i}>
                  <td>{new Date(m.at).toLocaleString('ru-RU')}</td>
                  <td>{m.red} <b>{m.red_score}:{m.yellow_score}</b> {m.yellow}</td>
                  <td className={`c${m.winner}`}>{m.winner ? m.yellow : m.red}</td>
                  <td>{t(`reason.${m.reason}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
