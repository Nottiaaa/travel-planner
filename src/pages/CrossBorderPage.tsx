import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { PlannerPageShell } from "../components/PlannerPageShell";
import { useTrips } from "../lib/store";
import { firstDay, plans, quotes, sources } from "../../data/trips/2027-new-year/zhuhai-hong-kong";
import "../styles/cross-border.css";

export const crossBorderSlug = "2027-new-year";
const options = [
  { key: "muiwo", label: "住梅窝" },
  { key: "mongkok", label: "住旺角" },
  { key: "zhuhai", label: "回珠海" },
] as const;
const dates = ["12.31 珠海", "01.01 赴港", "01.02 返程"];
const money = (value: number) => "¥" + value.toLocaleString("zh-CN", { maximumFractionDigits: 2 });

function ctrip(id: number, night: number) {
  const [start, end] = night === 0 ? ["2026-12-31", "2027-01-01"] : ["2027-01-01", "2027-01-02"];
  return `https://hotels.ctrip.com/hotels/${id}.html?checkin=${start}&checkout=${end}&adult=2&room=1`;
}

function QuoteList({ night }: { night: number }) {
  return (
    <ul className="cross-border__quotes">
      {quotes.filter(quote => quote.night === night).map(quote => (
        <li key={quote.id}>
          <div>
            <a href={ctrip(quote.id, night)} target="_blank" rel="noreferrer">{quote.name} ↗</a>
            <div>{quote.room}</div>
            <p>{quote.note}</p>
          </div>
          <strong>{money(quote.price)}</strong>
        </li>
      ))}
    </ul>
  );
}

export function CrossBorderPage() {
  const { slug } = useParams();
  const { trips } = useTrips();
  const trip = trips.find(item => item.slug === slug);
  const [selected, setSelected] = useState<(typeof options)[number]["key"]>("muiwo");
  const [selectedDay, setSelectedDay] = useState(0);
  const [first, setFirst] = useState(428);
  const [secondOverride, setSecondOverride] = useState<number | null>(null);
  const [other, setOther] = useState(1700);
  if (!trip || slug !== crossBorderSlug) return <Navigate to="/" replace />;

  const option = plans[selected];
  const second = secondOverride ?? option.price;
  const total = first + second + other;
  const timeline = selectedDay === 0 ? firstDay : option.days[selectedDay - 1];

  function budgetField(label: string, value: number, onChange: (value: number) => void) {
    return (
      <label>
        <span>{label}</span>
        <input type="number" min={0} step={0.01} value={value}
          onChange={event => onChange(Math.max(0, event.currentTarget.valueAsNumber || 0))} />
      </label>
    );
  }

  return (
    <PlannerPageShell trip={trip} active="cross-border">
      <div className="module-container cross-border">
        <header className="module-hero module-hero--compact">
          <h1>珠港跨年</h1>
          <p>2026.12.31 – 2027.01.02 · 三天两夜 · 候选草案</p>
        </header>

        <section aria-labelledby="cross-routes">
          <h2 id="cross-routes">路线与第二晚住宿</h2>
          <div className="cross-border__choices" role="group" aria-label="第二晚住宿">
            {options.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={selected === key} onClick={() => {
                setSelected(key);
                setSecondOverride(null);
              }}>{label} <span>{money(plans[key].price)}</span></button>
            ))}
          </div>
          <p className="cross-border__summary" aria-live="polite">{option.summary}</p>
          <dl className="cross-border__route">
            <div><dt>12.31</dt><dd>广州、唐家湾 → 吉大会合 → 海滨泳场 → 德翰海景房</dd></div>
            <div><dt>01.01</dt><dd>{option.map[0]}</dd></div>
            <div><dt>01.02</dt><dd>{option.map[1]}</dd></div>
          </dl>
        </section>

        <section aria-labelledby="cross-days">
          <h2 id="cross-days">每日行程</h2>
          <div className="cross-border__choices" role="group" aria-label="行程日期">
            {dates.map((label, i) => <button key={label} type="button" aria-pressed={selectedDay === i}
              onClick={() => setSelectedDay(i)}>{label}</button>)}
          </div>
          <dl className="cross-border__route">
            {timeline.map(([slot, activity]) => <div key={slot}><dt>{slot}</dt><dd>{activity}</dd></div>)}
          </dl>
        </section>

        <section aria-labelledby="cross-hotels">
          <h2 id="cross-hotels">大床房比价</h2>
          <p>境内携程 2026 年 12 月 26 日价格快照，两人一间。香港价含税费，以结算页为准。</p>
          <div className="cross-border__columns">
            <div>
              <h3>12.31 珠海</h3>
              <QuoteList night={0} />
              <p><a href={ctrip(446564, 1)} target="_blank" rel="noreferrer">德翰 1 月 1 日同房型 ¥457 ↗</a>，当天 18:00 前免费取消。原房续住需确认。</p>
            </div>
            <div>
              <h3>01.01 香港</h3>
              <QuoteList night={1} />
              <p>以上香港房价均不可取消。银矿湾海景大床含双早，¥782 ＋到店另付 ¥22。</p>
            </div>
          </div>
          <details><summary>其他查到的房源</summary>
            <p>长洲芳姐可口渡假屋 ¥394，需搭船。大埔旅店 ¥399，23:00 后才能入住。嘉湖海逸 ¥1,129、南寓 ¥1,145、帝景 ¥1,210、屯门贝尔特 ¥1,307、悦来 ¥1,323，均为列表起价，具体床宽及房型待核实。</p>
          </details>
        </section>

        <section aria-labelledby="cross-budget">
          <h2 id="cross-budget">双人预算</h2>
          <p>交通、餐饮和机动费暂按 ¥1,700 试算，各条路线的实际交通费会不同。</p>
          <div className="cross-border__budget">
            <div>
              {budgetField("珠海第一晚", first, setFirst)}
              {budgetField(option.label, second, setSecondOverride)}
              {budgetField("交通、餐饮及其他", other, setOther)}
            </div>
            <div aria-live="polite">
              <output aria-label="双人合计">{money(total)}</output>
              <p>住宿 {money(first + second)} · 人均 {money(total / 2)}</p>
            </div>
          </div>
        </section>

        <footer>
          <p>元旦晚间船班、节日接驳和行李寄存待核对。</p>
          <ul>{sources.map(source => <li key={source.url}>
            <a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>
          </li>)}</ul>
        </footer>
      </div>
    </PlannerPageShell>
  );
}
