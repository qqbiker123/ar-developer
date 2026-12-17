import { useEffect, useRef, useState } from 'react';
import { asset, Lang } from '../lib/data';
import { sculpture } from '../lib/sculpture';
import Icon from './Icon';

const shapes = ['knot', 'orbit', 'wave'] as const;
export default function Art({ lang }: { lang: Lang }) {
  const ru = lang === 'ru';
  const ref = useRef<HTMLCanvasElement>(null);
  const [form, setForm] = useState(0);
  const [paused, setPaused] = useState(true);
  const [ready, setReady] = useState(false);
  const state = useRef({ paused: true, form: 0, redraw: () => {} });
  useEffect(() => {
    const canvas = ref.current!;
    const control = state.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Interpolate the three centre lines without rebuilding the mesh on each click.
    const blend = new Float32Array([1, 0, 0]);
    const from = blend.slice();
    let target = 0,
      started = 0;
    let scene: ReturnType<typeof sculpture>;
    let visible = false,
      frame = 0,
      last = 0,
      clock = 4.5;
    let drag: { id: number; x: number; y: number; at: number } | undefined;
    let x = 0,
      y = 0,
      vx = 0,
      vy = 0,
      lx = 0,
      ly = 0,
      tx = 0,
      ty = 0;
    let scale = 1,
      frames = 0,
      total = 0;
    // Подбираем разрешение под размер экрана и фактическую частоту кадров.
    function resize() {
      const width = Math.round(
        Math.min(1120, canvas.clientWidth * Math.min(devicePixelRatio, 2)) * scale,
      );
      if (width > 0 && width !== canvas.width) {
        canvas.width = width;
        canvas.height = Math.round(width / 1.12);
      }
    }
    function draw(now: number) {
      frame = 0;
      if (!visible || document.hidden || document.querySelector('dialog[open]')) return;
      if (!scene) {
        scene = sculpture(canvas);
        if (!scene) return;
        resize();
        setReady(true);
      }
      const elapsed = last ? now - last : 34;
      if (elapsed >= 31 || control.paused || drag) {
        const dt = Math.min(60, elapsed);
        last = now;
        if (!control.paused) {
          if (!drag) clock += dt * 0.00029;
          if (!drag && !motion.matches) {
            const friction = Math.exp(-dt / 280);
            x += vx * dt;
            y += vy * dt;
            vx *= friction;
            vy *= friction;
          }
          if (!drag && elapsed < 150) {
            total += elapsed;
            if (++frames === 40) {
              if (total / frames > 44 && scale > 0.6) {
                scale = Math.max(0.6, scale - 0.2);
                resize();
              } else if (total / frames < 36 && scale < 0.98) {
                scale = Math.min(1, scale + 0.1);
                resize();
              }
              total = frames = 0;
            }
          }
        }
        const amount = control.paused ? 1 : 1 - Math.exp(-dt / 145);
        lx += (tx - lx) * amount;
        ly += (ty - ly) * amount;
        if (target !== control.form) {
          from.set(blend);
          target = control.form;
          started = now;
        }
        const progress = control.paused || motion.matches ? 1 : Math.min(1, (now - started) / 680);
        const ease = progress * progress * (3 - 2 * progress);
        for (let i = 0; i < blend.length; i++) {
          blend[i] = from[i] * (1 - ease) + (i === target ? ease : 0);
        }
        scene.render(clock, x, y, lx, ly, blend);
      }
      if (!control.paused) frame = requestAnimationFrame(draw);
    }
    function wake() {
      if (visible && !frame && !document.hidden && !document.querySelector('dialog[open]')) {
        frame = requestAnimationFrame(draw);
      }
    }
    control.redraw = wake;
    function preference() {
      control.paused = motion.matches;
      setPaused(control.paused);
      wake();
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      vx = vy = 0;
    }
    function move(e: PointerEvent) {
      if (!e.isPrimary) return;
      if (drag) {
        const gain = 4.4 / canvas.clientWidth;
        const dx = (e.clientX - drag.x) * gain,
          dy = (drag.y - e.clientY) * gain;
        const ms = Math.max(9, e.timeStamp - drag.at);
        x += dx;
        y += dy;
        vx = Math.max(-0.008, Math.min(0.008, dx / ms));
        vy = Math.max(-0.008, Math.min(0.008, dy / ms));
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      } else if (control.paused) return;
      const rect = canvas.getBoundingClientRect();
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.8;
      ty = (0.5 - (e.clientY - rect.top) / rect.height) * 0.8;
      wake();
    }
    function up(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      if (e.timeStamp - drag.at > 110 || control.paused || e.type === 'pointercancel') vx = vy = 0;
      drag = undefined;
      if (e.pointerType !== 'mouse') tx = ty = 0;
      wake();
    }
    function leave() {
      if (!drag && !control.paused) {
        tx = ty = 0;
      }
    }
    function key(e: KeyboardEvent) {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      x += e.key === 'ArrowLeft' ? -0.18 : e.key === 'ArrowRight' ? 0.18 : 0;
      y += e.key === 'ArrowDown' ? -0.18 : e.key === 'ArrowUp' ? 0.18 : 0;
      wake();
    }
    function lost(e: Event) {
      e.preventDefault();
      scene = undefined;
      visible = false;
      cancelAnimationFrame(frame);
      frame = 0;
      setReady(false);
    }
    function restored() {
      visible = true;
      wake();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      wake();
    });
    const sizing = new ResizeObserver(() => {
      resize();
      wake();
    });
    observer.observe(canvas);
    sizing.observe(canvas);
    preference();
    const events = {
      pointerdown: down,
      pointermove: move,
      pointerup: up,
      pointercancel: up,
      pointerleave: leave,
      keydown: key,
      webglcontextlost: lost,
      webglcontextrestored: restored,
    };
    for (const [name, fn] of Object.entries(events))
      canvas.addEventListener(name, fn as EventListener);
    motion.addEventListener('change', preference);
    document.addEventListener('visibilitychange', wake);
    document.addEventListener('close', wake, true);
    return () => {
      cancelAnimationFrame(frame);
      scene?.dispose();
      observer.disconnect();
      sizing.disconnect();
      for (const [name, fn] of Object.entries(events))
        canvas.removeEventListener(name, fn as EventListener);
      motion.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', wake);
      document.removeEventListener('close', wake, true);
    };
  }, []);
  const names = ru ? ['Узел', 'Орбита', 'Волна'] : ['Knot', 'Orbit', 'Wave'];
  const label = ru
    ? paused
      ? 'Запустить анимацию'
      : 'Остановить анимацию'
    : paused
      ? 'Play animation'
      : 'Pause animation';
  const rotate = ru
    ? 'Вращайте фигуру перетаскиванием или стрелками'
    : 'Drag or use arrow keys to rotate';
  return (
    <div className="art">
      <img hidden={ready} src={asset('/knot.webp')} width="1140" height="1056" alt="" />
      <canvas ref={ref} tabIndex={ready ? 0 : -1} aria-label={rotate} title={rotate} />
      {ready && (
        <div
          className="art-tools"
          role="group"
          aria-label={ru ? 'Управление фигурой' : 'Shape controls'}
        >
          {shapes.map((name, i) => (
            <button
              key={name}
              className="round form-choice"
              aria-label={names[i]}
              title={names[i]}
              aria-pressed={i === form}
              onClick={() => {
                state.current.form = i;
                setForm(i);
                state.current.redraw();
              }}
            >
              <Icon name={name} size={19} />
              <span aria-hidden="true">{names[i]}</span>
            </button>
          ))}
          <button
            className="round motion"
            aria-label={label}
            title={label}
            onClick={() => {
              state.current.paused = !paused;
              setPaused(!paused);
              state.current.redraw();
            }}
          >
            <Icon name={paused ? 'play' : 'pause'} size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
