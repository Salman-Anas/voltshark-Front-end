import { useId, useMemo, useState } from 'react';
import { SAVINGS_DEFAULTS as D } from '../data/site.js';
import { batteryKwh } from '../lib/bikes.js';
import './Savings.css';

const fmt = (n) => Math.round(n).toLocaleString('en-US');

function Odometer({ value }) {
  const digits = fmt(value).split('');
  return (
    <span className="odo" aria-hidden="true">
      {digits.map((d, i) =>
        /\d/.test(d) ? (
          <span className="odo__col" key={`${digits.length}-${i}`}>
            <span className="odo__strip" style={{ transform: `translateY(-${Number(d) * 10}%)` }}>
              {'0123456789'.split('').map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        ) : (
          <span className="odo__sep" key={`${digits.length}-${i}`}>{d}</span>
        )
      )}
    </span>
  );
}

export default function Savings({ bike }) {
  const id = useId();
  const kwh = batteryKwh(bike.battery);
  // Energy per km from this model's battery and average; the default covers models without a battery figure.
  const kwhPerKm = kwh && bike.mileage ? (kwh / bike.mileage) * 1.1 : D.evKwhPerKm;
  const [km, setKm] = useState(40);
  const [petrol, setPetrol] = useState(D.petrolPricePerLitre);
  const [power, setPower] = useState(D.electricityPricePerUnit);

  const r = useMemo(() => {
    const monthKm = km * 30;
    const litres = monthKm / D.petrolBikeKmPerLitre;
    const petrolCost = litres * (Number(petrol) || 0);
    const evCost = monthKm * kwhPerKm * (Number(power) || 0);
    return { petrolCost, evCost, saved: Math.max(petrolCost - evCost, 0), co2: litres * D.co2KgPerLitre, ratio: petrolCost ? evCost / petrolCost : 0 };
  }, [km, petrol, power, kwhPerKm]);

  const fill = ((km - 5) / (150 - 5)) * 100;

  return (
    <section className="savings" id="savings" aria-labelledby="savings-title">
      <div className="wrap savings__grid">
        <div className="savings__controls">
          <h2 id="savings-title">What you'd save</h2>
          <p className="lede">Move the slider to match your daily ride. Prices are editable if yours are different.</p>

          <div className="savings__slider">
            <label htmlFor={`${id}-km`}>
              Daily distance <output htmlFor={`${id}-km`}>{km} km</output>
            </label>
            <input
              id={`${id}-km`}
              type="range"
              min="5"
              max="150"
              step="5"
              value={km}
              onChange={(e) => setKm(Number(e.target.value))}
              style={{ '--fill': `${fill}%` }}
              data-cursor="Drag"
            />
          </div>

          <div className="savings__prices">
            <div className="field">
              <label htmlFor={`${id}-petrol`}>Petrol, {D.currency} per litre</label>
              <input id={`${id}-petrol`} type="number" inputMode="decimal" min="0" value={petrol} onChange={(e) => setPetrol(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor={`${id}-power`}>Electricity, {D.currency} per unit</label>
              <input id={`${id}-power`} type="number" inputMode="decimal" min="0" value={power} onChange={(e) => setPower(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="savings__result" aria-live="polite">
          <p className="savings__label">You keep about</p>
          <p className="savings__big">
            <span className="savings__cur">{D.currency}</span>
            <Odometer value={r.saved} />
            <span className="sr-only">{fmt(r.saved)}</span>
            <span className="savings__per">a month</span>
          </p>

          <div className="savings__bars">
            <div className="savings__bar">
              <span>Petrol bike</span>
              <div className="savings__track"><span className="savings__fill savings__fill--petrol" style={{ transform: 'scaleX(1)' }} /></div>
              <strong>{D.currency} {fmt(r.petrolCost)}</strong>
            </div>
            <div className="savings__bar">
              <span>{bike.name}</span>
              <div className="savings__track"><span className="savings__fill savings__fill--ev" style={{ transform: `scaleX(${Math.max(r.ratio, 0.01)})` }} /></div>
              <strong>{D.currency} {fmt(r.evCost)}</strong>
            </div>
          </div>

          <p className="savings__note">
            That's {D.currency} {fmt(r.saved * 12)} a year and {fmt(r.co2)} kg less CO₂ every month. Based on a {D.petrolBikeKmPerLitre} km/l petrol commuter and the {bike.name}'s {bike.battery || 'battery'} with an average of {bike.mileage} km, plus 10% charging losses.
          </p>
        </div>
      </div>
    </section>
  );
}
