import { BUNKERING_STATS } from './bunkeringContent';

const StatValue = ({ value }) => <b>{value}</b>;

const BunkeringStats = () => (
  <section
    className="mb-section mb-stats"
    id="bunkering-stats"
    aria-labelledby="mb-stats-title"
  >
    <div className="container">
      <div className="mb-section-heading">
        <p className="mb-eyebrow">Bunkering at a glance</p>
        <h2 id="mb-stats-title">Marine Bunkering in Numbers</h2>
      </div>
      <div className="mb-stats-grid">
        {BUNKERING_STATS.map(({ value, label, historical }) => (
          <article
            className={`mb-stat-card${historical ? ' mb-stat-card--historical' : ''}`}
            key={value}
          >
            <StatValue value={value} />
            <span>{label}</span>
            {historical && <small>Historical &middot; reported 2021</small>}
          </article>
        ))}
      </div>
      <p className="mb-stats-note">
        Historical figures based on CPC&apos;s reported 2021 performance.{' '}
        <a
          href="https://ceypetco.gov.lk/wp-content/uploads/2025/08/2021-_English.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          Source: CPC Annual Report 2021
        </a>
      </p>
    </div>
  </section>
);

export default BunkeringStats;
