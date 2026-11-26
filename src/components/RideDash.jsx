import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP } from '../lib/motion.js';
import { createEngineSound } from '../lib/engineSound.js';
import { decimalsOf, formatHours, formatNumber } from '../lib/bikes.js';
import { ARC, polar } from './Gauge.jsx';
import { countUp } from './Picker.jsx';
import './RideDash.css';

const ROAD_SCALE = 90; // one real second of riding covers 90 seconds of road
const FULL_CHARGE_SECONDS = 6; // a full 0 to 100% charge plays in this many real seconds

const clock = (h) => {
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

function phasesFor(bike) {
  return [
    { id: 'go', title: 'Twist the throttle', body: `Hold the pedal. The ${bike.name} pulls from a standstill, with no gears to work through.` },
    { id: 'top', title: `Top speed: ${formatNumber(bike.topSpeed, decimalsOf(bike.topSpeed))} km/h`, body: `Keep holding and it settles at ${bike.topSpeed} km/h. Watch the range gauge: a full battery is good for about ${bike.mileage} km.` },
    { id: 'coast', title: 'Ease off', body: 'Let go and it rolls to a stop. The trip meter shows how far that charge took you.' },
    { id: 'charge', title: `Plug in: ${formatHours(bike.chargeTime)}`, body: 'Empty to full from a regular home socket. Press Plug in to watch a full charge, sped up.' },
  ];
}

export default function RideDash({ bike }) {
  const root = useRef(null);
  const sim = useRef(null);
  const [phase, setPhase] = useState(0);
  const [muted, setMuted] = useState(false);
  const [tried, setTried] = useState(false);
  const [charging, setCharging] = useState(false);
  const [note, setNote] = useState('');

  const { topSpeed, mileage, chargeTime } = bike;
  const gaugeMax = Math.max(40, Math.ceil((topSpeed * 1.12) / 20) * 20);
  const tickStep = gaugeMax <= 120 ? 20 : 40;
  const ticks = Array.from({ length: gaugeMax / tickStep + 1 }, (_, i) => i * tickStep);
  const minor = Array.from({ length: gaugeMax / (tickStep / 2) + 1 }, (_, i) => (i * tickStep) / 2);
  const phases = phasesFor(bike);
  const [topX1, topY1] = polar(topSpeed / gaugeMax, 45.5);
  const [topX2, topY2] = polar(topSpeed / gaugeMax, 50);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 70%' } });
        tl.from('.dash__cluster', { rotateX: 28, y: 80, autoAlpha: 0, duration: 1.2, ease: 'expo.out' })
          .from('.dash__tick, .dash__label', { autoAlpha: 0, duration: 0.4, stagger: 0.02 }, 0.4)
          .from('.dash__stat', { y: 30, autoAlpha: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out' }, 0.2);
        countUp(tl, root.current.querySelector('.dash__stats'), 0.3, 1.6);
        // Needle sweep to the top and back, like a cluster self-test.
        const n = { v: 0 };
        tl.to(n, { v: 1, duration: 0.7, ease: 'power2.inOut', yoyo: true, repeat: 1, onUpdate: () => sim.current?.sweep(n.v) }, 0.6);
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [bike._id] }
  );

  // Ride simulation. Hold to ride, let go to coast, plug in to charge.
  useEffect(() => {
    const section = root.current;
    const q = (s) => section.querySelector(s);
    const el = {
      speedArc: q('.dash__arc--speed'),
      needle: q('.dash__needle'),
      rangeArc: q('.dash__arc--range'),
      speedNum: q('.dash__speed-num'),
      rangeNum: q('.dash__range-num'),
      battNum: q('.dash__batt-num'),
      info: q('.dash__info'),
      rail: q('.dash__rail-fill'),
      cells: [...section.querySelectorAll('.dash__cell')],
    };
    const s = { speed: 0, battery: 100, trip: 0, held: false, charging: false, pendingPlug: false, chargedFor: 0, phase: 0, raf: 0, last: 0, sound: null, sweepV: 0 };
    sim.current = s;

    const render = () => {
      const shown = s.sweepV ? (s.sweepV * topSpeed) / gaugeMax : s.speed / gaugeMax;
      el.speedArc.style.strokeDashoffset = ARC * (1 - shown);
      el.needle.style.transform = `rotate(${-135 + 270 * shown}deg)`;
      el.rangeArc.style.strokeDashoffset = ARC * (1 - s.battery / 100);
      el.speedNum.textContent = String(Math.round(s.sweepV ? s.sweepV * topSpeed : s.speed)).padStart(2, '0');
      el.rangeNum.textContent = Math.round((s.battery / 100) * mileage);
      el.battNum.textContent = Math.round(s.battery);
      const lit = Math.ceil((s.battery / 100) * el.cells.length - 0.001);
      el.cells.forEach((c, i) => c.classList.toggle('is-on', i < lit));
      if (s.charging) el.info.textContent = `⚡ ${clock(s.chargedFor)} h · full in ${formatHours(((100 - s.battery) / 100) * chargeTime)}`;
      else el.info.textContent = `Trip ${s.trip.toFixed(1)} km`;
      el.rail.style.transform = `scaleY(${(s.phase + (s.phase === 0 ? s.speed / topSpeed : 1)) / 4})`;
      section.dataset.state = s.charging ? 'charging' : s.held && s.battery > 0 ? 'riding' : s.speed > 0 ? 'coast' : 'idle';
      section.dataset.low = s.battery < 20 ? 'true' : 'false';
      section.style.setProperty('--shake', s.held && s.battery > 0 ? `${0.4 + (s.speed / topSpeed) * 1.2}px` : '0px');
    };

    const setPh = (p) => {
      if (p === s.phase) return;
      s.phase = p;
      setPhase(p);
    };

    const step = (now) => {
      const dt = Math.min((now - s.last) / 1000, 0.05);
      s.last = now;
      const powered = s.held && s.battery > 0;

      if (powered) {
        s.speed = Math.min(topSpeed, s.speed + (topSpeed * 0.12 + (topSpeed - s.speed) * 0.9) * dt);
      } else if (s.speed > 0) {
        const decel = s.pendingPlug ? 30 + s.speed * 0.8 : 6 + s.speed * 0.28;
        s.speed = Math.max(0, s.speed - decel * dt);
      }
      const km = (s.speed / 3600) * dt * ROAD_SCALE;
      s.trip += km;
      if (powered) s.battery = Math.max(0, s.battery - (km / mileage) * 100);
      if (s.held && s.battery <= 0) setNote('Battery empty. Plug in to charge.');

      if (s.pendingPlug && s.speed === 0) {
        s.pendingPlug = false;
        s.beginCharge();
      }

      if (s.charging) {
        s.battery = Math.min(100, s.battery + (100 / FULL_CHARGE_SECONDS) * dt);
        s.chargedFor += (chargeTime / FULL_CHARGE_SECONDS) * dt;
        if (s.battery >= 100) {
          s.charging = false;
          setCharging(false);
          setNote(`Fully charged in ${formatHours(s.chargedFor)}. Ready to ride ${mileage} km.`);
        }
      }

      if (s.charging || s.pendingPlug) setPh(s.charging ? 3 : 2);
      else if (powered) setPh(s.speed >= topSpeed - 0.5 ? 1 : 0);
      else if (s.speed > 0) setPh(2);

      render();
      s.sound?.update({ speed: s.speed / Math.max(topSpeed, 1), throttle: powered ? 1 : 0 });

      if (s.held || s.speed > 0 || s.charging || s.pendingPlug) s.raf = requestAnimationFrame(step);
      else s.raf = 0;
    };

    s.start = () => {
      if (!s.raf) {
        s.last = performance.now();
        s.raf = requestAnimationFrame(step);
      }
    };
    s.sweep = (v) => {
      if (s.held || s.speed > 0) return;
      s.sweepV = v;
      render();
    };
    s.render = render;
    s.beginCharge = () => {
      s.chargedFor = 0;
      const begin = () => {
        s.charging = true;
        setCharging(true);
        s.start();
      };
      // Already full: run it down first so the whole charge time plays out.
      if (s.battery > 98) {
        setNote(`Showing a full charge from empty: ${formatHours(chargeTime)} at home.`);
        gsap.to(s, { battery: 0, duration: 0.8, ease: 'power2.in', onUpdate: render, onComplete: begin });
      } else {
        setNote(`Charging from ${Math.round(s.battery)}%.`);
        begin();
      }
    };

    render();
    return () => {
      cancelAnimationFrame(s.raf);
      s.sound?.close();
    };
  }, [topSpeed, mileage, chargeTime, gaugeMax]);

  const press = (on) => {
    const s = sim.current;
    if (!s || s.held === on) return;
    s.held = on;
    s.sweepV = 0;
    root.current.classList.toggle('is-throttle', on);
    if (on) {
      s.pendingPlug = false;
      if (s.charging) {
        s.charging = false;
        setCharging(false);
      }
      if (s.battery <= 0) setNote('Battery empty. Plug in to charge.');
      else setNote('');
      if (!s.sound) {
        s.sound = createEngineSound();
        s.sound?.setMuted(muted);
      }
      if (s.battery > 0) s.sound?.rev();
      setTried(true);
    }
    s.start();
  };

  const plug = () => {
    const s = sim.current;
    if (!s) return;
    if (s.charging) {
      s.charging = false;
      setCharging(false);
      setNote(`Unplugged at ${Math.round(s.battery)}%.`);
      s.render();
      return;
    }
    s.sweepV = 0;
    if (s.speed > 0) {
      // Brake to a stop, then plug in (handled in the animation loop).
      s.pendingPlug = true;
      setNote('Pulling over to plug in…');
      s.start();
      return;
    }
    s.beginCharge();
  };

  const toggleSound = () => {
    sim.current?.sound?.setMuted(!muted);
    setMuted(!muted);
  };

  return (
    <section className="dash" id="ride" ref={root} data-state="idle" aria-labelledby="ride-title">
      <div className="dash__glow" aria-hidden="true" />
      <div className="wrap dash__grid">
        <div className="dash__story">
          <h2 id="ride-title">Take it for a spin</h2>

          <dl className="dash__stats">
            <div className="dash__stat" data-on={phase <= 1}>
              <dt>Top speed</dt>
              <dd><span data-count={topSpeed} data-decimals={decimalsOf(topSpeed)}>{topSpeed}</span><small>km/h</small></dd>
            </div>
            <div className="dash__stat" data-on={phase <= 2}>
              <dt>Average</dt>
              <dd><span data-count={mileage} data-decimals={decimalsOf(mileage)}>{mileage}</span><small>km per charge</small></dd>
            </div>
            <div className="dash__stat" data-on={phase === 3}>
              <dt>Charging</dt>
              <dd><span data-count={chargeTime} data-decimals={decimalsOf(chargeTime)}>{chargeTime}</span><small>hours</small></dd>
            </div>
          </dl>

          <div className="dash__phases">
            <div className="dash__rail" aria-hidden="true"><span className="dash__rail-fill" /></div>
            <ol>
              {phases.map((ph, i) => (
                <li key={ph.id} className={i === phase ? 'is-active' : i < phase ? 'is-past' : ''} aria-current={i === phase ? 'step' : undefined}>
                  <h3>{ph.title}</h3>
                  <p>{ph.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="dash__viewport">
          <div className="dash__cluster" role="img" aria-label={`Animated instrument cluster for the ${bike.name}: speed up to ${topSpeed} km/h, range up to ${mileage} km, and charging time of ${formatHours(chargeTime)}`}>
            <div className="dash__gauge">
              <svg viewBox="0 0 100 100">
                <g transform="rotate(135 50 50)">
                  <circle className="dash__track" cx="50" cy="50" r="42" />
                  <circle className="dash__arc dash__arc--speed" cx="50" cy="50" r="42" />
                </g>
                {minor.map((v) => {
                  const major = v % tickStep === 0;
                  const [x1, y1] = polar(v / gaugeMax, major ? 34 : 35.5);
                  const [x2, y2] = polar(v / gaugeMax, 37.5);
                  return <line key={v} className={`dash__tick${major ? ' is-major' : ''}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
                })}
                {ticks.map((v) => {
                  const [x, y] = polar(v / gaugeMax, 28.5);
                  return <text key={v} className="dash__label" x={x} y={y}>{v}</text>;
                })}
                <line className="dash__top-mark" x1={topX1} y1={topY1} x2={topX2} y2={topY2} />
                <g className="dash__needle">
                  <line x1="50" y1="50" x2="50" y2="15" />
                  <circle cx="50" cy="50" r="3.2" />
                </g>
              </svg>
              <div className="dash__readout">
                <span className="dash__speed-num">00</span>
                <small>km/h</small>
              </div>
            </div>

            <div className="dash__center">
              <span className="dash__mode">
                <span data-for="idle">Ready</span>
                <span data-for="riding">Ride</span>
                <span data-for="coast">Coast</span>
                <span data-for="charging">Charge</span>
              </span>
              <svg className="dash__bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 14h6.5L9 22l11-13h-7z" /></svg>
            </div>

            <div className="dash__gauge dash__gauge--range">
              <svg viewBox="0 0 100 100">
                <g transform="rotate(135 50 50)">
                  <circle className="dash__track" cx="50" cy="50" r="42" />
                  <circle className="dash__arc dash__arc--range" cx="50" cy="50" r="42" />
                </g>
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const [x1, y1] = polar(f, 34);
                  const [x2, y2] = polar(f, 37.5);
                  return <line key={f} className="dash__tick is-major" x1={x1} y1={y1} x2={x2} y2={y2} />;
                })}
                {[['E', 0], ['½', 0.5], ['F', 1]].map(([t, f]) => {
                  const [x, y] = polar(f, 28.5);
                  return <text key={t} className="dash__label" x={x} y={y}>{t}</text>;
                })}
              </svg>
              <div className="dash__readout">
                <span className="dash__range-num">{mileage}</span>
                <small>km left</small>
              </div>
            </div>

            <div className="dash__bottom">
              <div className="dash__battery" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => <span className="dash__cell" key={i} style={{ '--i': i }} />)}
              </div>
              <span className="dash__pct"><span className="dash__batt-num">100</span>%</span>
              <span className="dash__info">Trip 0.0 km</span>
            </div>
          </div>

          <p className="dash__note" aria-live="polite">{note}</p>

          <div className="dash__controls">
            <button
              type="button"
              className="dash__pedal"
              aria-label="Throttle. Press and hold to ride, let go to slow down."
              data-cursor="Hold"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                press(true);
              }}
              onPointerUp={() => press(false)}
              onPointerCancel={() => press(false)}
              onLostPointerCapture={() => press(false)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  press(true);
                }
              }}
              onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && press(false)}
              onBlur={() => press(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              <span className="dash__pedal-pad" aria-hidden="true">
                <span className="dash__pedal-ribs" />
                <svg className="dash__pedal-bolt" viewBox="0 0 24 24"><path d="M13.5 2 4 14h6.5L9 22l11-13h-7z" /></svg>
              </span>
              <span className="dash__pedal-hint">{tried ? 'Hold to ride · let go to stop' : 'Press and hold to ride'}</span>
            </button>

            <div className="dash__side">
              <button type="button" className={`dash__plug${charging ? ' is-on' : ''}`} onClick={plug} aria-pressed={charging}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5" />
                </svg>
                {charging ? 'Unplug' : 'Plug in'}
              </button>
              <button type="button" className="dash__sound" onClick={toggleSound} aria-pressed={!muted}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9h4l5-4v14l-5-4H4z" />
                  {muted ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
                </svg>
                Sound {muted ? 'off' : 'on'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
