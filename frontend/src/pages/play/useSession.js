import { useEffect, useRef, useState } from 'react';
import { createSession } from '../../game/session.js';
import { t } from '../../texts.js';

export function useSession(onOver) {
  const canvas = useRef(null);
  const overlay = useRef(null);
  const stage = useRef(null);
  const session = useRef(null);
  const handler = useRef(onOver);
  handler.current = onOver;
  const [hud, setHud] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      session.current = createSession({
        canvas: canvas.current, overlay: overlay.current, stage: stage.current,
        translate: t,
        onHud: setHud,
        onOver: (snapshot) => handler.current(snapshot),
      });
    } catch (error) {
      console.error(error);
      setFailed(true); // нет WebGL
    }
    return () => { session.current?.destroy(); session.current = null; };
  }, []);

  return { canvas, overlay, stage, session, hud, failed };
}
