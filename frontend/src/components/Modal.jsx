export default function Modal({ title, children, actions = [], tone }) {
  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title}>
        <h1 className={tone}>{title}</h1>
        {children}
        <div className="btns">
          {actions.map((a) => (
            <button key={a.label} type="button" className={`btn${a.primary ? ' primary' : ''}${a.danger ? ' danger' : ''}`} onClick={a.onClick}>{a.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
