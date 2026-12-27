import { Link, NavLink, useParams } from 'react-router-dom';
import FieldDiagram from '../components/FieldDiagram.jsx';
import { t } from '../texts.js';
import SECTIONS from './rulesContent.js';

export default function Rules() {
  const { section } = useParams();
  const index = Math.max(0, SECTIONS.findIndex((s) => s.id === section));
  const current = SECTIONS[index];
  const prev = SECTIONS[index - 1];
  const next = SECTIONS[index + 1];

  return (
    <div className="wrap rules">
      <aside>
        {SECTIONS.map((s, i) => (
          <NavLink key={s.id} to={`/rules/${s.id}`} className={i === index ? 'on' : ''}><span>{i + 1}</span>{s.title}</NavLink>
        ))}
      </aside>
      <article>
        <h1>{current.title}</h1>
        {current.diagram && <FieldDiagram special={current.diagram === 'special'} />}
        {current.blocks.map(([ref, title, items]) => (
          <section key={title} className="rule">
            <h2><small>§ {ref}</small>{title}</h2>
            <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        ))}
        {current.inGame && <p className="note"><b>{t('rules.inGame')}:</b> {current.inGame}</p>}
        <div className="pager">
          {prev ? <Link className="btn" to={`/rules/${prev.id}`}>← {t('rules.prev')}</Link> : <span />}
          {next ? <Link className="btn primary" to={`/rules/${next.id}`}>{t('rules.next')} →</Link> : <Link className="btn primary" to="/play">{t('rules.try')} →</Link>}
        </div>
      </article>
    </div>
  );
}
