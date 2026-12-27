import { Link } from 'react-router-dom';
import FieldDiagram from '../components/FieldDiagram.jsx';
import { t } from '../texts.js';

export default function Home() {
  return (
    <div className="wrap">
      <section className="hero">
        <div>
          <h1>{t('home.title')}</h1>
          <p>{t('home.lead')}</p>
          <div className="btns">
            <Link className="btn primary" to="/play">{t('home.play')}</Link>
            <Link className="btn" to="/rules">{t('home.rules')}</Link>
          </div>
        </div>
        <FieldDiagram />
      </section>
      <h2>{t('home.how')}</h2>
      <ol className="stages">
        {[1, 2, 3].map((n) => <li key={n}><b>{t(`home.s${n}.t`)}</b><p>{t(`home.s${n}.d`)}</p></li>)}
      </ol>
    </div>
  );
}
