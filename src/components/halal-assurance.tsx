import styles from './halal-assurance.module.css';

// Brand copy supplied in the design reference; this badge is not a certifier logo.
const standards = [
  { title: 'Every branch certified', text: 'No location-by-location exceptions, and none planned.' },
  { title: 'No alcohol on site', text: 'Every BRIM is an alcohol-free room, by design.' },
  { title: 'One supply chain', text: 'The same approved suppliers serve the whole estate.' },
];

export function HalalAssurance() {
  return <section id="fully-halal" className={styles.section} aria-labelledby="halal-title">
    <div className={styles.inner}>
      <div className={styles.panel}>
        <div className={styles.identity}>
          <span className={styles.badge} aria-hidden="true">
            <svg viewBox="0 0 80 80" fill="none">
              <circle cx="40" cy="40" r="39" fill="#f5f5f2" />
              <circle cx="40" cy="40" r="25" stroke="currentColor" strokeWidth="1.2" />
              <text x="40" y="44" textAnchor="middle" fill="currentColor" fontSize="25" fontFamily="Tahoma, Arial, sans-serif" lang="ar">حلال</text>
              <text x="40" y="56" textAnchor="middle" fill="currentColor" fontSize="7" fontWeight="700" fontFamily="Arial, sans-serif" letterSpacing=".8">HALAL</text>
            </svg>
          </span>
          <p className={styles.label}>FULLY HALAL</p>
          <p className={styles.tagline}>Hand-slaughtered · Alcohol-free</p>
        </div>
        <div className={styles.content}>
          <p className={styles.eyebrow}>At every branch</p>
          <h2 id="halal-title">EVERY BRIM IS FULLY HALAL.</h2>
          <p className={styles.intro}>Hemel Hempstead to Edinburgh, and every site opening after them — the certification, the suppliers and the standard behind the counter are identical.</p>
          <div className={styles.standards}>
            {standards.map(standard => <div key={standard.title}><h3>{standard.title}</h3><p>{standard.text}</p></div>)}
          </div>
        </div>
      </div>
    </div>
  </section>;
}
