import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import LandingNav from '../components/LandingNav.jsx';
import '../styles/landing.css';

const STEPS = [
  {
    title: 'Tes Diagnostik',
    body: 'Kerjakan soal Easy, Medium, dan Hard untuk mengukur pemahamanmu terhadap berbagai topik web development.',
    meta: 'Easy 10 · Medium 20 · Hard 30 poin',
  },
  {
    title: 'Identifikasi Skill Gap',
    body: 'Hasil tes membantu mengidentifikasi kemampuan yang sudah kamu kuasai dan topik yang masih perlu kamu pelajari.',
    meta: 'Akurasi per topik',
  },
  {
    title: 'Jalur Belajar',
    body: 'Modul belajar disusun berdasarkan topik yang perlu kamu tingkatkan, sehingga kamu dapat belajar dengan lebih terarah.',
    meta: 'Modul berurutan',
  },
];

// Band edges and Bloom stages match server/src/scoring.js and the question bank.
const LEVELS = [
  { key: 'new', level: 'NEW', range: '0–40', span: 40, path: 'Fondasi JavaScript dan DOM', bloom: 'Remember' },
  { key: 'beginner', level: 'BEGINNER', range: '41–70', span: 30, path: 'REST API dan React', bloom: 'Understand' },
  { key: 'intermediate', level: 'INTERMEDIATE', range: '71–100', span: 30, path: 'Integrasi full-stack dan optimasi', bloom: 'Apply · Analyze' },
];

const BENEFITS = [
  { title: 'Tahu posisimu sekarang', body: 'Skor 0–100 dan level yang jelas, dihitung dari jawabanmu sendiri, bukan dari penilaian diri.' },
  { title: 'Gap yang terlihat', body: 'Topik yang lemah ditunjukkan langsung, jadi kamu tidak perlu menebak apa yang harus dipelajari berikutnya.' },
  { title: 'Diuji lewat kode', body: 'Soal diagnostik berupa soal coding yang dinilai per test case.' },
  { title: 'Modul sesuai kelemahanmu', body: 'Modul diurutkan dari topik yang paling menahan skormu, sehingga waktu belajar dipakai di bagian yang paling perlu.' },
  { title: 'Progres di satu tempat', body: 'Level, modul yang selesai, dan riwayat submission tersimpan di akunmu.' },
];

// Illustration only: the hero panel is labelled CONTOH, and these numbers are not anyone's result.
const SAMPLE_TOPICS = [
  { tag: 'javascript', pct: 86, gap: false },
  { tag: 'dom', pct: 78, gap: false },
  { tag: 'async', pct: 33, gap: true },
  { tag: 'rest-api', pct: 25, gap: true },
];
const SAMPLE_SCORE = 58;

/**
 * Reveals .lp-reveal blocks as they scroll in. Motion is opt-in: the page renders
 * fully visible until this runs, and stays that way under prefers-reduced-motion.
 */
function useReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    root.classList.add('lp--motion');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    root.querySelectorAll('.lp-reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [rootRef]);
}

function HeroPanel() {
  return (
    <aside className="lp-panel" aria-label="Contoh hasil tes diagnostik">
      <div className="lp-panel__code">
        <div className="lp-panel__codehead">
          <span>soal-07.js</span>
          <span>MEDIUM · APPLY</span>
        </div>
        <pre><code>
          <span className="tk-k">async function</span>{' '}<span className="tk-f">getItems</span>{'() {\n  '}
          <span className="tk-k">const</span>{' res = '}<span className="tk-k">await</span>{' fetch('}<span className="tk-s">'/api/items'</span>{');\n  '}
          <span className="tk-k">return</span>{' res.json();'}<span className="lp-caret" aria-hidden="true" />{'\n}'}
        </code></pre>
      </div>

      <div className="lp-panel__body">
        <div className="lp-panel__head">
          <span className="lp-panel__title">Hasil diagnostik</span>
          <span className="label lp-panel__tag"><span className="lp-pulse" aria-hidden="true" />Contoh</span>
        </div>

        <div className="lp-panel__score">
          <span className="metric">{SAMPLE_SCORE}<span className="metric__unit">/100</span></span>
          <span className="label label--green">Beginner</span>
        </div>
        <div className="lp-scale" aria-hidden="true">
          <div className="lp-scale__fill" style={{ '--to': `${SAMPLE_SCORE}%` }} />
          <div className="lp-scale__edge" style={{ left: '40%' }} />
          <div className="lp-scale__edge" style={{ left: '70%' }} />
        </div>
        <div className="lp-scale__ticks mono" aria-hidden="true">
          <span>0</span><span style={{ left: '40%' }}>40</span><span style={{ left: '70%' }}>70</span><span>100</span>
        </div>

        <ul className="lp-topics">
          {SAMPLE_TOPICS.map((t) => (
            <li key={t.tag}>
              <span className="mono">{t.tag}</span>
              <span className="bar"><span className={`bar__fill${t.gap ? ' bar__fill--amber' : ''}`} style={{ display: 'block', width: `${t.pct}%` }} /></span>
              <span className={`mono lp-topics__pct${t.gap ? ' amber' : ''}`}>{t.pct}%</span>
              <span className={`lp-topics__state${t.gap ? ' amber' : ' green'}`}>{t.gap ? 'Perlu dipelajari' : 'Dikuasai'}</span>
            </li>
          ))}
        </ul>

        <div className="lp-panel__next">
          <span className="muted">Modul pertama di jalurmu</span>
          <span className="lp-panel__module">Async dan Promise</span>
        </div>
      </div>
    </aside>
  );
}

/** Public landing page for guests. A signed-in visitor never sees it: GuestOnly sends them to /overview. */
export default function Landing() {
  const rootRef = useRef(null);
  useReveal(rootRef);

  function scrollToHowItWorks(event) {
    const target = document.getElementById('cara-kerja');
    if (!target) return;
    event.preventDefault();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // Move focus too, so keyboard and screen reader users land where the page scrolled.
    target.focus({ preventScroll: true });
  }

  return (
    <div className="lp" ref={rootRef}>
      <LandingNav />

      <main>
        {/* ---- hero ---- */}
        <section className="lp-hero lp-wrap">
          <div className="lp-hero__copy">
            <div className="label label--green lp-reveal">Diagnostik skill web development</div>
            <h1 className="lp-display lp-reveal" style={{ '--i': 1 }}>
              Kenali skill
              <span className="lp-inline lp-inline--code" aria-hidden="true">fn()</span>
              web development kamu. Temukan
              <span className="lp-inline lp-inline--gap" aria-hidden="true"><i /><i /><i /></span>
              gap-nya.
            </h1>
            <p className="lp-lead lp-reveal" style={{ '--i': 2 }}>
              Gapcheck membantu kamu memahami kemampuan web development yang kamu miliki saat ini melalui
              tes diagnostik berbasis soal coding. Temukan skill yang sudah kamu kuasai dan area yang perlu ditingkatkan.
            </p>
            <div className="lp-actions lp-reveal" style={{ '--i': 3 }}>
              <Link className="btn btn--lg" to="/register">Mulai Diagnostik</Link>
              <a className="btn btn--ghost btn--lg" href="#cara-kerja" onClick={scrollToHowItWorks}>Pelajari Cara Kerjanya</a>
            </div>
            <div className="label lp-hero__meta lp-reveal" style={{ '--i': 4 }}>
              3 tingkat soal · dinilai per test case · dipetakan ke Taksonomi Bloom
            </div>
          </div>
          <div className="lp-hero__visual lp-reveal" style={{ '--i': 2 }}>
            <HeroPanel />
          </div>
        </section>

        {/* ---- what is gapcheck ---- */}
        <section className="lp-section lp-wrap lp-about" aria-labelledby="lp-about-title">
          <div className="lp-section__side lp-reveal">
            <div className="label label--green">01 · Tentang</div>
            <h2 id="lp-about-title" className="lp-h2">Apa itu Gapcheck?</h2>
          </div>
          <div className="lp-about__text lp-reveal" style={{ '--i': 1 }}>
            <p className="lp-about__lead">
              Gapcheck adalah platform diagnostik skill web development. Sebelum mengikuti jalur belajar,
              kamu mengukur dulu kemampuanmu saat ini, supaya tidak mengulang yang sudah dikuasai atau
              melompati dasar yang belum kuat.
            </p>
            <p>
              Tes diagnostik berisi soal coding yang dinilai per test case. Dari jawabanmu, Gapcheck menghitung
              akurasi untuk tiap topik, seperti JavaScript, DOM, async, REST API, dan React, sehingga terlihat
              bagian mana yang sudah kuat dan mana yang masih perlu dipelajari.
            </p>
            <p>
              Setiap soal juga dipetakan ke tahap <strong>Taksonomi Bloom</strong>: Remember (mengingat),
              Understand (memahami), lalu Apply dan Analyze (menerapkan dan menganalisis). Hasilnya tidak hanya
              menunjukkan benar atau salah, tetapi juga sampai tahap berpikir mana pemahamanmu sudah stabil.
            </p>
          </div>
        </section>

        {/* ---- how it works ---- */}
        <section
          id="cara-kerja"
          tabIndex={-1}
          className="lp-section lp-wrap lp-how"
          aria-labelledby="lp-how-title"
        >
          <div className="lp-section__side lp-how__side lp-reveal">
            <div className="label label--green">02 · Cara kerja</div>
            <h2 id="lp-how-title" className="lp-h2">Dari satu tes ke jalur belajar yang terarah.</h2>
            <p>Tiga langkah, dan setiap langkah memakai hasil langkah sebelumnya.</p>
          </div>
          <ol className="lp-steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="lp-step lp-reveal" style={{ '--i': i + 1 }}>
                <span className="lp-step__num mono">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="lp-step__title">{s.title}</h3>
                  <p className="lp-step__body">{s.body}</p>
                </div>
                <span className="label lp-step__meta">{s.meta}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* ---- skill levels ---- */}
        <section className="lp-levels" aria-labelledby="lp-levels-title">
          <div className="lp-wrap">
            <div className="lp-levels__head lp-reveal">
              <div>
                <div className="label lp-levels__kicker">03 · Level</div>
                <h2 id="lp-levels-title" className="lp-h2 lp-levels__title">Mulai dari level yang sesuai denganmu.</h2>
              </div>
              <p className="lp-levels__intro">
                Setiap orang datang dengan bekal yang berbeda. Karena itu kamu dites lebih dulu: skor tertimbang
                dari tes diagnostik menempatkanmu di salah satu dari tiga level, dan jalur belajarmu dimulai dari sana.
              </p>
            </div>

            <ol className="lp-ladder">
              {LEVELS.map((l, i) => (
                <li key={l.key} className={`lp-rung lp-rung--${l.key} lp-reveal`} style={{ '--span': l.span, '--i': i + 1 }}>
                  <div className="lp-rung__bar" aria-hidden="true" />
                  <div className="lp-rung__label">
                    <span className="label lp-rung__level">{l.level}</span>
                    <span className="mono lp-rung__range">{l.range}</span>
                  </div>
                  <h3 className="lp-rung__path">{l.path}</h3>
                  <div className="lp-rung__bloom">
                    <span className="label">Bloom</span> <span className="mono">{l.bloom}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---- why gapcheck ---- */}
        <section className="lp-section lp-wrap lp-why" aria-labelledby="lp-why-title">
          <div className="lp-why__head lp-reveal">
            <div className="label label--green">04 · Kenapa Gapcheck</div>
            <h2 id="lp-why-title" className="lp-h2">Belajar berdasarkan hasil tesmu sendiri.</h2>
          </div>
          <ul className="lp-bento">
            {BENEFITS.map((b, i) => (
              <li key={b.title} className={`lp-tile lp-tile--${i + 1} lp-reveal`} style={{ '--i': i }}>
                <span className="mono lp-tile__num">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="lp-tile__title">{b.title}</h3>
                <p className="lp-tile__body">{b.body}</p>
                {i === 0 && (
                  <div className="lp-tile__scale" aria-hidden="true">
                    <div className="lp-scale"><div className="lp-scale__fill lp-scale__fill--loop" /><div className="lp-scale__edge" style={{ left: '40%' }} /><div className="lp-scale__edge" style={{ left: '70%' }} /></div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* ---- final cta ---- */}
        <section className="lp-wrap lp-cta" aria-labelledby="lp-cta-title">
          <h2 id="lp-cta-title" className="lp-display lp-cta__title lp-reveal">
            Mulai dari levelmu. Berkembang dengan arah yang jelas.
          </h2>
          <div className="lp-cta__side lp-reveal" style={{ '--i': 1 }}>
            <p>Ketahui kemampuanmu sekarang dan temukan apa yang perlu kamu pelajari selanjutnya.</p>
            <Link className="btn btn--lg" to="/register">Mulai Diagnostik</Link>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot__inner">
          <span className="wordmark"><span className="wordmark__mark" />gapcheck</span>
          <span className="muted">Diagnostik skill web development.</span>
        </div>
      </footer>
    </div>
  );
}
