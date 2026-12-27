import { useRef } from 'react';

const DEAD = 0.18;
const dead = (v) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

export default function Joystick({ team, onChange, nitroLabel }) {
  const knob = useRef(null);
  const pointer = useRef(null);
  const value = useRef({ t: 0, s: 0, b: false });
  const push = (patch) => { value.current = { ...value.current, ...patch }; onChange(value.current); };

  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const radius = box.width / 2;
    let x = (e.clientX - box.left - radius) / (radius * 0.75);
    let y = (e.clientY - box.top - radius) / (radius * 0.75);
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    knob.current.style.transform = `translate(${x * radius * 0.55}px, ${y * radius * 0.55}px)`;
    push({ t: -dead(y), s: dead(x) });
  };
  const release = (e) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    knob.current.style.transform = '';
    push({ t: 0, s: 0 });
  };

  return (
    <div className={`pad pad${team}`}>
      <button type="button" className="nitro-btn"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); push({ b: true }); }}
        onPointerUp={() => push({ b: false })} onPointerCancel={() => push({ b: false })} onLostPointerCapture={() => push({ b: false })}>
        {nitroLabel}
      </button>
      <div className="joy"
        onPointerDown={(e) => { pointer.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
        onPointerMove={(e) => { if (e.pointerId === pointer.current) move(e); }}
        onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        <span ref={knob} />
      </div>
    </div>
  );
}
