import { useEffect, useRef } from 'react';
import { ScrollTrigger, gsap, useGSAP } from '../lib/motion.js';
import Hero from '../components/Hero.jsx';
import Ticker from '../components/Ticker.jsx';
import RideDash from '../components/RideDash.jsx';
import WalkAround from '../components/WalkAround.jsx';
import Anatomy from '../components/Anatomy.jsx';
import Powertrain from '../components/Powertrain.jsx';
import Specs from '../components/Specs.jsx';
import Buy from '../components/Buy.jsx';
import Savings from '../components/Savings.jsx';
import Gallery from '../components/Gallery.jsx';
import OrderDialog from '../components/OrderDialog.jsx';
import { ModelCard, scaleFor } from '../components/Picker.jsx';
import SectionBoundary from '../components/SectionBoundary.jsx';
import { setPageMeta, bikeTitle, bikeDescription, bikeJsonLd, coverFor } from '../lib/seo.js';
import './BikePage.css';

function OtherModels({ bikes, current }) {
  const root = useRef(null);
  const others = bikes.filter((b) => b._id !== current._id);
  const scale = scaleFor(bikes);

  useGSAP(
    () => {
      gsap.from('.others .mcard-wrap', { y: 80, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: root.current, start: 'top 75%' } });
    },
    { scope: root }
  );

  if (!others.length) return null;
  return (
    <section className="others" ref={root} aria-labelledby="others-title">
      <div className="wrap">
        <h2 id="others-title">Also in the range</h2>
        <div className="others__grid">
          {others.map((b) => <ModelCard key={b._id} bike={b} index={bikes.indexOf(b)} scale={scale} compact />)}
        </div>
      </div>
    </section>
  );
}

export default function BikePage({ bike, bikes, ready }) {
  const hasWalk = bike.images.some((i) => i.title);
  const hasAnatomy = bike.anatomy?.image && bike.anatomy.hotspots.length > 0;
  const hasPower = bike.images.some((i) => i.kind === 'battery' || i.kind === 'motor');

  useEffect(() => {
    setPageMeta({ title: bikeTitle(bike), description: bikeDescription(bike), path: `/bikes/${bike.slug}`, image: coverFor(bike), jsonLd: bikeJsonLd(bike) });
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [bike]);

  return (
    <main>
      <SectionBoundary name="Hero"><Hero bike={bike} ready={ready} /></SectionBoundary>
      <SectionBoundary name="Ticker"><Ticker bike={bike} /></SectionBoundary>
      <SectionBoundary name="RideDash"><RideDash bike={bike} /></SectionBoundary>
      {hasWalk && <SectionBoundary name="WalkAround"><WalkAround bike={bike} /></SectionBoundary>}
      {hasAnatomy && <SectionBoundary name="Anatomy"><Anatomy bike={bike} /></SectionBoundary>}
      {hasPower && <SectionBoundary name="Powertrain"><Powertrain bike={bike} /></SectionBoundary>}
      <SectionBoundary name="Specs"><Specs bike={bike} /></SectionBoundary>
      <SectionBoundary name="Buy"><Buy bike={bike} /></SectionBoundary>
      <SectionBoundary name="Savings"><Savings bike={bike} /></SectionBoundary>
      {bike.images.length > 1 && <SectionBoundary name="Gallery"><Gallery bike={bike} /></SectionBoundary>}
      <SectionBoundary name="OrderDialog"><OrderDialog bike={bike} /></SectionBoundary>
      <SectionBoundary name="OtherModels"><OtherModels bikes={bikes} current={bike} /></SectionBoundary>
    </main>
  );
}
