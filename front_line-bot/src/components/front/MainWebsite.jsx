import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRightOutlined, DownOutlined, LeftOutlined, LoginOutlined, MessageOutlined } from "@ant-design/icons";
import useLbWorld from "../../ui/useLbWorld";
import { limitTone } from "../../ui/format";
import { LangSwitch } from "../../ui/AppShell";
import Flag from "../../ui/Flag";
import { FirstCard, GameCard, PromoCard, ProviderCard, PROVIDERS, DEMO } from "./FlexCards";
import { BRAND, LOGIN_PATH } from "./siteConfig";
import useContactUrl from "./useContactUrl";
import HOME_COPY from "./homeCopy";
import "./home.css";

const THEME = "#5b2bd1";
const DAY_START = 6 * 60; // the rail runs 06:00 → 06:00 next day

// Thai has no spaces between words; keep loanwords the line breaker does not know in one piece.
const LOANWORDS = /(บรอดแคสต์|โปรโมชั่น|คีย์เวิร์ด|แพ็กเกจ|แอดมิน)/;
const nb = (text) => {
  const parts = String(text).split(LOANWORDS);
  if (parts.length === 1) return text;
  return parts.map((p, i) => (i % 2 ? <span className="nw" key={i}>{p}</span> : p));
};

const pad = (n) => String(n).padStart(2, "0");
const fmtClock = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
// minutes since 06:00, 0..1439
const dayPos = (min) => (((min - DAY_START) % 1440) + 1440) % 1440;

const MOMENTS = [
  { id: "morning", at: 8 * 60 },
  { id: "noon", at: 12 * 60 },
  { id: "afternoon", at: 15 * 60 },
  { id: "evening", at: 20 * 60 },
  { id: "night", at: 2 * 60 },
];

// which moment the bot is "in" at a given clock time
const momentAt = (min) => {
  const p = dayPos(min);
  let idx = MOMENTS.length - 1;
  MOMENTS.forEach((m, i) => {
    if (dayPos(m.at) <= p) idx = i;
  });
  return dayPos(MOMENTS[0].at) > p ? MOMENTS.length - 1 : idx;
};

const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

const THEMES = ["#5b2bd1", "#0f766e", "#c2410c", "#1e40af", "#18181b"];
const CARD_LANGS = [
  ["TH", "TH"],
  ["EN", "GB"],
  ["MM", "MM"],
];
const DEMO_USAGE = [
  { key: "gameTime", used: 15, limit: 20 },
  { key: "promotion", used: 4, limit: 10 },
  { key: "keyword", used: 12, limit: 30 },
  { key: "broadcast", used: 2, limit: 5 },
];

/* ---------------- chat ---------------- */

function Carousel({ children }) {
  return <div className="chat-carousel">{children}</div>;
}

function Conversation({ id, site, t }) {
  const card = site === "en" ? "EN" : "TH";
  const p = { site, lang: card };
  switch (id) {
    case "morning":
      return (
        <>
          <Msg me time="08:00">BONUSTIME</Msg>
          <Bot><ProviderCard theme={THEME} site={site} /></Bot>
          <Stamp>{t.chat.tapProvider}</Stamp>
          <Bot time="08:01">
            <Carousel>
              <FirstCard theme={THEME} {...p} />
              <GameCard game="forest" win={86} spin={42} mult={25} {...p} />
              <GameCard game="pearl" win={78} spin={35} mult={15} {...p} />
            </Carousel>
          </Bot>
        </>
      );
    case "noon":
      return (
        <>
          <Stamp>{t.chat.broadcast}</Stamp>
          <Bot time="12:00">
            <Carousel>
              <PromoCard art="promoDaily" theme={THEME} {...p} />
              <PromoCard art="promoNew" theme={THEME} {...p} />
              <PromoCard art="promoWeek" theme={THEME} {...p} />
            </Carousel>
          </Bot>
        </>
      );
    case "afternoon":
      return (
        <>
          <Msg me time="15:02">BONUSTIME</Msg>
          <Stamp>{t.chat.tapProvider}</Stamp>
          <Bot time="15:02">
            <Carousel>
              <GameCard game="forest" win={93} spin={58} mult={50} {...p} />
              <GameCard game="chest" win={88} spin={47} mult={30} {...p} />
              <GameCard game="pearl" win={71} spin={30} mult={10} {...p} />
            </Carousel>
          </Bot>
        </>
      );
    case "evening":
      return (
        <>
          <Msg me time="20:14">PROMOTION</Msg>
          <Bot time="20:14">
            <Carousel>
              <PromoCard art="promoNew" theme={THEME} {...p} />
              <PromoCard art="promoWeek" theme={THEME} {...p} />
              <PromoCard art="promoDaily" theme={THEME} {...p} />
            </Carousel>
          </Bot>
        </>
      );
    default:
      return (
        <>
          <Msg me time="02:07">{t.chat.nightAsk}</Msg>
          <Bot time="02:07">
            <p className="chat-text">{t.chat.nightReply}</p>
          </Bot>
          <Msg me time="02:08">{t.chat.thanks}</Msg>
        </>
      );
  }
}

function Msg({ me, time, children }) {
  return (
    <div className={`chat-row ${me ? "is-me" : ""}`}>
      {time && <span className="chat-time num">{time}</span>}
      <p className="chat-me">{children}</p>
    </div>
  );
}

function Bot({ time, children }) {
  return (
    <div className="chat-row is-bot">
      <span className="chat-avatar" aria-hidden="true">W</span>
      <div className="chat-bot">
        {children}
        {time && <span className="chat-time num">{time}</span>}
      </div>
    </div>
  );
}

function Stamp({ children }) {
  return <div className="chat-stamp">{children}</div>;
}

// ids: the conversations shown, oldest first; the last one is the newest and plays in.
function ChatScreen({ ids, framed = true, label, site, t }) {
  const body = useRef(null);
  const last = ids[ids.length - 1];
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const calm = first.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    first.current = false;
    el.scrollTo({ top: el.scrollHeight, behavior: calm ? "auto" : "smooth" });
  }, [last, ids.length, site]);
  return (
    <div className={framed ? "phone" : "chat-frame"} role="img" aria-label={label}>
      <div className="phone-screen">
        <div className="phone-bar">
          <LeftOutlined aria-hidden="true" />
          <span className="chat-avatar is-lg" aria-hidden="true">W</span>
          <b>{DEMO[site].name}</b>
        </div>
        <div className="phone-chat" ref={body}>
          <div className="chat-log">
            {ids.map((id) => (
              <div className={`chat-stack ${id === last ? "is-new" : ""}`} key={id}>
                <Conversation id={id} site={site} t={t} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- page parts ---------------- */

// Same anatomy and classes as ui/Scorebug (header size), with the copy set by this page's language.
function DemoScorebug({ t }) {
  return (
    <div className="lb-bug lb-bug--header" role="img" aria-label={t.plan.bugAria}>
      <div className="lb-bug-plan">PRO</div>
      <div className="lb-bug-clock tone-live">
        23<small>{t.plan.days}</small>
      </div>
      <div className="lb-bug-lims">
        {DEMO_USAGE.map((u) => (
          <span key={u.key} className={`tone-${limitTone(u.used, u.limit)}`}>
            {t.plan.usage[u.key]} <b>{u.used}/{u.limit}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function Actions({ t, contactUrl }) {
  return (
    <div className="hp-actions">
      <a className="hp-btn is-go" href={contactUrl} target="_blank" rel="noopener noreferrer">
        <MessageOutlined aria-hidden="true" />
        {t.askLine}
      </a>
      <a className="hp-btn is-out" href={LOGIN_PATH}>
        <LoginOutlined aria-hidden="true" />
        {t.customerSignIn}
      </a>
    </div>
  );
}

function Rail({ needleRef, readoutRef, active, t }) {
  const ticks = Array.from({ length: 25 }, (_, i) => i);
  return (
    <nav className="rail" aria-label={t.railAria}>
      <div className="rail-track">
        {ticks.map((i) => (
          <span key={i} aria-hidden="true" className={`rail-tick ${i % 6 === 0 ? "is-major" : ""}`} style={{ top: `${(i / 24) * 100}%` }} />
        ))}
        {MOMENTS.map((m, i) => (
          <a
            key={m.id}
            href={`#m-${m.id}`}
            className={`rail-stop ${i === active ? "is-on" : ""}`}
            style={{ top: `${(dayPos(m.at) / 1440) * 100}%` }}
          >
            <em className="num">{fmtClock(m.at)}</em>
            <i aria-hidden="true" />
            <span>{nb(t.moments[m.id].short)}</span>
          </a>
        ))}
        <span className="rail-needle" ref={needleRef} aria-hidden="true">
          <b className="num" ref={readoutRef}>--:--</b>
        </span>
      </div>
    </nav>
  );
}

/* phones: the same clock as a horizontal strip pinned under the nav */
function DayStrip({ needleRef, readoutRef, active }) {
  return (
    <div className="strip" aria-hidden="true">
      <b className="strip-read num" ref={readoutRef}>--:--</b>
      <div className="strip-track">
        {MOMENTS.map((m, i) => (
          <span key={m.id} className={`strip-dot ${i === active ? "is-on" : ""}`} style={{ left: `${(dayPos(m.at) / 1440) * 100}%` }} />
        ))}
        <span className="strip-needle" ref={needleRef} />
      </div>
    </div>
  );
}

/* ---------------- page ---------------- */

function MainWebsite() {
  useLbWorld();
  const { i18n } = useTranslation();
  const site = (i18n.language || "th").startsWith("en") ? "en" : "th";
  const contactUrl = useContactUrl();
  const t = HOME_COPY[site];

  const [live, setLive] = useState(nowMinutes);
  const [active, setActive] = useState(() => momentAt(nowMinutes()));
  const [mode, setMode] = useState("live"); // live (hero) | scroll (inside the day)
  const [theme, setTheme] = useState(THEMES[0]);
  const [cardLang, setCardLang] = useState(site === "en" ? "EN" : "TH");
  const articles = useRef([]);
  const needle = useRef(null);
  const readout = useRef(null);
  const needle2 = useRef(null);
  const readout2 = useRef(null);
  const liveRef = useRef(live);
  liveRef.current = live;

  // The card-language demo follows a change of page language.
  useEffect(() => {
    setCardLang(site === "en" ? "EN" : "TH");
  }, [site]);

  useEffect(() => {
    document.title = `${BRAND.name} · ${t.title}`;
    document.documentElement.lang = t.htmlLang;
  }, [t]);

  useEffect(() => {
    // The page renders after load, so honour a deep link such as /#plan once it exists.
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
    const timer = setInterval(() => setLive(nowMinutes()), 20000);
    return () => clearInterval(timer);
  }, []);

  // Scroll drives the clock: between two moments the needle interpolates their times.
  useEffect(() => {
    let raf = 0;
    const place = (min) => {
      const pct = `${(dayPos(min) / 1440) * 100}%`;
      if (needle.current) needle.current.style.top = pct;
      if (needle2.current) needle2.current.style.left = pct;
      if (readout.current) readout.current.textContent = fmtClock(min);
      if (readout2.current) readout2.current.textContent = fmtClock(min);
      // the needle pill sits over the hour column: hide an hour label while the pill covers it
      const at = dayPos(min);
      document.querySelectorAll(".rail-stop").forEach((el, i) => {
        el.dataset.covered = Math.abs(dayPos(MOMENTS[i].at) - at) < 48 ? "1" : "";
      });
    };
    const update = () => {
      raf = 0;
      const els = articles.current.filter(Boolean);
      if (!els.length) return;
      const vh = window.innerHeight;
      const probe = vh * 0.5;
      const centers = els.map((el) => {
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      const firstTop = els[0].getBoundingClientRect().top;
      if (firstTop > vh * 0.62) {
        setMode("live");
        setActive(momentAt(liveRef.current));
        place(liveRef.current);
        return;
      }
      setMode("scroll");
      let i = 0;
      while (i < centers.length - 1 && centers[i + 1] <= probe) i += 1;
      const from = dayPos(MOMENTS[i].at);
      let min = from;
      if (i < centers.length - 1 && centers[i] < probe) {
        const to = dayPos(MOMENTS[i + 1].at);
        const k = Math.min(1, Math.max(0, (probe - centers[i]) / (centers[i + 1] - centers[i])));
        min = from + (to - from) * k;
      }
      const near = i < centers.length - 1 && probe - centers[i] > (centers[i + 1] - centers[i]) * 0.55 ? i + 1 : i;
      setActive(near);
      place(min + DAY_START);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [live, site]);

  const liveMoment = MOMENTS[momentAt(live)];
  const shown = MOMENTS[active];
  const liveCopy = t.moments[liveMoment.id];
  const chat = { site, t };

  return (
    <div className={`hp is-${site}`} lang={t.htmlLang}>
      <a className="hp-skip" href="#day">{t.skip}</a>
      <header className="hp-nav">
        <a className="hp-brand" href="/" aria-label={`${BRAND.name} ${t.brandHome}`}>
          <img className="hp-mark" src={BRAND.logo} alt="" width="36" height="34" />
          <span>{BRAND.name}</span>
        </a>
        <nav aria-label={t.mainNav} className="hp-links">
          <a href="#day">{t.nav.day}</a>
          <a href="#setup">{t.nav.setup}</a>
          <a href="#plan">{t.nav.plan}</a>
        </nav>
        <div className="hp-navact">
          <LangSwitch className="hp-lang" />
          <a className="hp-btn is-ghost is-sm" href={LOGIN_PATH}>{t.signIn}</a>
          <a className="hp-btn is-go is-sm" href={contactUrl} target="_blank" rel="noopener noreferrer">{t.addLine}</a>
        </div>
      </header>

      <main>
        <section className={`day ${mode === "scroll" ? "is-scroll" : ""}`} id="day" aria-label={t.dayAria}>
          <DayStrip needleRef={needle2} readoutRef={readout2} active={active} />
          <div className="day-copy">
            <div className="hero">
              <h1>
                {t.h1Lead} <em>{t.h1Em}</em>
              </h1>
              <p className="hero-lede">{nb(t.lede)}</p>
              <Actions t={t} contactUrl={contactUrl} />
              <div className={`hero-now ${mode === "live" ? "" : "is-past"}`}>
                <span className="hero-clock num">{fmtClock(live)}</span>
                <span className="hero-nowtxt">
                  {t.nowLead}
                  <b>{nb(liveCopy.now)}</b>
                </span>
              </div>
              <div className="hero-chat">
                <ChatScreen
                  ids={MOMENTS.slice(0, momentAt(live) + 1).map((m) => m.id)}
                  framed={false}
                  label={t.chat.label(fmtClock(live), liveCopy.title)}
                  {...chat}
                />
              </div>
              <a className="hero-scroll" href="#m-morning">
                {t.heroScroll} <DownOutlined aria-hidden="true" />
              </a>
            </div>

            {MOMENTS.map((m, i) => {
              const c = t.moments[m.id];
              return (
                <article
                  key={m.id}
                  id={`m-${m.id}`}
                  className={`moment ${mode === "scroll" && i === active ? "is-on" : ""}`}
                  ref={(el) => (articles.current[i] = el)}
                >
                  <p className="moment-hour num">{fmtClock(m.at)}</p>
                  <h2>{nb(c.title)}</h2>
                  <p className="moment-body">{nb(c.body)}</p>
                  <p className="moment-where">{nb(c.where)}</p>
                  <div className="moment-chat">
                    <ChatScreen ids={[m.id]} framed={false} label={t.chat.label(fmtClock(m.at), c.title)} {...chat} />
                  </div>
                </article>
              );
            })}
          </div>

          <div className="day-rail">
            <Rail needleRef={needle} readoutRef={readout} active={active} t={t} />
          </div>

          <div className="day-phone">
            <ChatScreen
              ids={MOMENTS.slice(0, active + 1).map((m) => m.id)}
              label={t.chat.label(fmtClock(shown.at), t.moments[shown.id].title)}
              {...chat}
            />
            <p className="phone-note">{t.chat.phoneNote}</p>
          </div>
        </section>

        <section className="setup" id="setup" aria-labelledby="setup-h">
          <div className="wrap">
            <div className="setup-head">
              <h2 id="setup-h">{t.setup.h2}</h2>
              <p>{nb(t.setup.lede)}</p>
            </div>

            <div className="setup-grid">
              <div className="stage">
                <div className="stage-controls">
                  <fieldset className="ctl">
                    <legend>{t.setup.themeLegend}</legend>
                    <div className="swatches">
                      {THEMES.map((hex, i) => (
                        <label key={hex} className="swatch" style={{ "--sw": hex }} title={t.setup.themes[i]}>
                          <input type="radio" name="theme" value={hex} checked={theme === hex} onChange={() => setTheme(hex)} />
                          <span className="lb-visually-hidden">{t.setup.themes[i]}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="ctl">
                    <legend>{t.setup.langLegend}</legend>
                    <div className="seg">
                      {CARD_LANGS.map(([k, flag]) => (
                        <button key={k} type="button" aria-pressed={cardLang === k} onClick={() => setCardLang(k)}>
                          <Flag code={flag} />
                          {t.setup.cardLangs[k]}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </div>
                <div className="stage-cards">
                  <FirstCard theme={theme} lang={cardLang} site={site} />
                  <GameCard game="chest" provider={PROVIDERS[1]} win={88} spin={47} mult={30} lang={cardLang} site={site} />
                  <PromoCard art="promoNew" theme={theme} lang={cardLang} site={site} />
                </div>
              </div>

              <div className="ledger">
                <div className="ledger-col">
                  <h3>{t.setup.teamH}</h3>
                  <ul>
                    {t.setup.team.map(([a, b]) => (
                      <li key={a}><b>{nb(a)}</b><span>{nb(b)}</span></li>
                    ))}
                  </ul>
                </div>
                <div className="ledger-col">
                  <h3>{t.setup.youH}</h3>
                  <ul>
                    {t.setup.you.map(([a, b]) => (
                      <li key={a}><b>{nb(a)}</b><span>{nb(b)}</span></li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="plan" id="plan" aria-labelledby="plan-h">
          <div className="wrap plan-grid">
            <div>
              <h2 id="plan-h">{nb(t.plan.h2)}</h2>
              <p className="plan-lede">{nb(t.plan.lede)}</p>
              <ul className="plan-facts">
                {t.plan.facts.map(([a, b]) => (
                  <li key={a}><b>{a}</b>{nb(b)}</li>
                ))}
              </ul>
            </div>
            <figure className="plan-demo">
              <div className="plan-bar lb-app">
                <span className="plan-title">{t.plan.demoTitle}</span>
                <DemoScorebug t={t} />
              </div>
              <figcaption>{t.plan.caption}</figcaption>
            </figure>
          </div>
        </section>

        <section className="start" aria-labelledby="start-h">
          <div className="wrap">
            <h2 id="start-h">{t.start.h2}</h2>
            <ol className="steps">
              {t.start.steps.map(([h, p], i) => (
                <li key={h}>
                  <span className="step-n num">{i + 1}</span>
                  <h3>{h}</h3>
                  <p>{nb(p)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="close" aria-labelledby="close-h">
          <div className="wrap close-inner">
            <p className="close-clock num" aria-hidden="true">{fmtClock(live)}</p>
            <h2 id="close-h">{t.close.h2}</h2>
            <Actions t={t} contactUrl={contactUrl} />
          </div>
        </section>
      </main>

      <footer className="hp-foot">
        <div className="wrap foot-inner">
          <a className="hp-brand" href="/">
            <img className="hp-mark" src={BRAND.logo} alt="" width="36" height="34" />
            <span>{BRAND.name}</span>
          </a>
          <nav aria-label={t.foot.nav}>
            <a href={contactUrl} target="_blank" rel="noopener noreferrer">{t.foot.contact} <ArrowRightOutlined aria-hidden="true" /></a>
            <a href={LOGIN_PATH}>{t.customerSignIn}</a>
            <LangSwitch className="hp-lang" placement="up" />
          </nav>
          <p className="foot-note">{t.foot.note}</p>
        </div>
      </footer>
    </div>
  );
}

export default MainWebsite;
