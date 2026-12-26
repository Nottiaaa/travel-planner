import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { Info, RotateCcw, WalletCards } from "lucide-react";
import { PlannerPageShell } from "../components/PlannerPageShell";
import { PlannerUnavailable } from "../components/PlannerUnavailable";
import { StatusBadge } from "../components/StatusBadge";
import { getTripBundle } from "../lib/data";
import { useTrips } from "../lib/store";
import { useStoredState } from "../lib/useStoredState";
import { cx } from "../lib/cx";
import { formatCurrency } from "../lib/format";
import { summarizeBudget } from "../lib/extensions";
import type { BudgetCategoryId, BudgetKind, BudgetLine } from "../types/travel";

const CATEGORY_COLORS: Record<BudgetCategoryId, string> = {
  transport: "var(--brand-fill)",
  stay: "var(--terra)",
  food: "var(--sage)",
  tickets: "var(--slate)",
  entertainment: "var(--warning)",
  shopping: "var(--success)",
  other: "var(--faint)",
};

const CATEGORY_SHORT: Record<BudgetCategoryId, string> = {
  transport: "交通",
  stay: "住宿",
  food: "餐饮",
  tickets: "门票",
  entertainment: "娱乐",
  shopping: "购物",
  other: "其他",
};

const KIND_TABS: { id: BudgetKind; label: string; helper: string }[] = [
  { id: "planned", label: "预计消费", helper: "估算与待核实项" },
  { id: "booked", label: "已预订消费", helper: "已下单但未必已发生" },
  { id: "actual", label: "实际消费", helper: "已经真实花掉的钱" },
];

function lineAmount(line: BudgetLine) {
  if (line.amountMin == null && line.amountMax == null) return "待核实";
  if (line.amountMin === line.amountMax) return formatCurrency(line.amountMin ?? 0, line.currency);
  return `${formatCurrency(line.amountMin ?? 0, line.currency)}–${formatCurrency(line.amountMax ?? 0, line.currency)}`;
}

function budgetMood(cap: number, plannedMin: number, plannedMax: number) {
  if (cap < plannedMin) return "over";
  if (cap < plannedMax) return "tight";
  return "safe";
}

export function BudgetPage() {
  const { slug = "" } = useParams();
  const { trips } = useTrips();
  const trip = trips.find((item) => item.slug === slug) ?? null;
  const bundle = getTripBundle(slug);
  const [localCap, setLocalCap] = useStoredState<number | null>(`atlas.budget.cap.v1.${slug}`, bundle?.budget.cap ?? null);
  const [capDraft, setCapDraft] = useState("");
  const [capError, setCapError] = useState("");
  const [kind, setKind] = useState<BudgetKind>("planned");

  useEffect(() => {
    setCapDraft(localCap != null ? String(localCap) : "");
  }, [localCap]);

  const summary = useMemo(() => (bundle ? summarizeBudget(bundle.budget) : null), [bundle]);
  const kindCounts = useMemo(() => {
    if (!bundle) return { planned: 0, booked: 0, actual: 0 };
    return {
      planned: bundle.budget.lines.filter((line) => line.kind === "planned").length,
      booked: bundle.budget.lines.filter((line) => line.kind === "booked").length,
      actual: bundle.budget.lines.filter((line) => line.kind === "actual").length,
    };
  }, [bundle]);

  if (!trip) return <PlannerUnavailable title="没有找到这趟旅行。" message="它可能尚未创建，或链接有误。" />;
  if (!bundle || !summary) {
    return <PlannerUnavailable title="还没有预算数据。" message="这趟旅行尚未建立结构化的 budget.json。请先补齐 JSON 并运行校验。" />;
  }

  const { budget, overview } = bundle;
  const travelers = overview.travelers.count;
  const days = bundle.itinerary.days.length;
  const midpointByCategory = summary.byCategory.map((category) => ({
    ...category,
    midpoint: category.max > 0 ? (category.min + category.max) / 2 : 0,
  }));
  const totalMidpoint = midpointByCategory.reduce((sum, category) => sum + category.midpoint, 0);
  const visibleKindLines = budget.lines.filter((line) => line.kind === kind);
  const plannedMin = summary.plannedMin;
  const plannedMax = summary.plannedMax;
  const perPersonMin = plannedMin / travelers;
  const perPersonMax = plannedMax / travelers;
  const perDayMin = plannedMin / days;
  const perDayMax = plannedMax / days;
  const mood = localCap != null ? budgetMood(localCap, plannedMin, plannedMax) : null;

  const saveCap = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(capDraft);
    if (!capDraft.trim() || !Number.isFinite(value) || value <= 0) {
      setCapError("请输入一个大于 0 的预算上限，或选择清除。");
      return;
    }
    setCapError("");
    setLocalCap(Math.round(value));
  };

  const remaining = localCap != null ? { min: localCap - plannedMax, max: localCap - plannedMin } : null;

  return (
    <PlannerPageShell trip={trip} active="budget">
      <div className="module-container">
        <header className="module-hero budget-hero">
          <div>
            <p className="eyebrow">MONEY / 预算预留，不是报价</p>
            <h1>先把钱花在哪里，说清楚。</h1>
          </div>
          <div className="module-hero__side">
            <p>
              预计、已预订、实际消费分开记账。未核实的项目不进入合计；预算上限未设定前，不显示“剩余”假数字。
              所有金额先按同一币种 CNY，日后可在每个预算行使用不同币种。
            </p>
          </div>
        </header>

        <div className="module-note">
          <Info size={16} strokeWidth={1.7} aria-hidden />
          <p>{budget.note}</p>
        </div>

        <section className="budget-summary" aria-label="预算摘要">
          <div className="budget-summary__main budget-stat budget-stat--lead">
            <span className="eyebrow">预算上限 · 2 人</span>
            {localCap != null ? (
              <strong>{formatCurrency(localCap)}</strong>
            ) : (
              <strong className="budget-stat__pending">待你们确认</strong>
            )}
            <form className="budget-cap-form" onSubmit={saveCap}>
              <label htmlFor="budget-cap-input">本机试算上限</label>
              <div>
                <input
                  id="budget-cap-input"
                  inputMode="numeric"
                  type="number"
                  min="1"
                  step="any"
                  placeholder="例如 5000"
                  value={capDraft}
                  onChange={(event) => setCapDraft(event.target.value)}
                  aria-describedby="budget-cap-help"
                />
                <button type="submit" className="btn btn--primary btn--small">
                  保存
                </button>
                {localCap != null && (
                  <button
                    type="button"
                    className="icon-button icon-button--quiet"
                    aria-label="清除本机预算上限"
                    onClick={() => {
                      setLocalCap(null);
                      setCapError("");
                    }}
                  >
                    <RotateCcw size={15} strokeWidth={1.8} aria-hidden />
                  </button>
                )}
              </div>
              <small id="budget-cap-help">只保存在这台设备的 localStorage，不改 budget.json，也不等于已确认的官方预算。</small>
              {capError && <span className="form-error" role="alert">{capError}</span>}
            </form>
          </div>

          <div className="budget-summary__grid">
            <div className="budget-stat">
              <span className="eyebrow">预计预留 · 已知估算</span>
              <strong>
                {formatCurrency(plannedMin)}–{formatCurrency(plannedMax)}
              </strong>
              <small>{summary.plannedEstimateCount} 行估算 · {summary.plannedPendingCount} 行待核实未计入</small>
            </div>
            <div className="budget-stat">
              <span className="eyebrow">已预订 / 实际</span>
              <strong>
                {formatCurrency(summary.bookedTotal)} <span>/</span> {formatCurrency(summary.actualTotal)}
              </strong>
              <small>{kindCounts.booked} 笔预订 · {kindCounts.actual} 笔实际</small>
            </div>
            <div className="budget-stat">
              <span className="eyebrow">人均 · {travelers} 人</span>
              <strong>{formatCurrency(perPersonMin)}–{formatCurrency(perPersonMax)}</strong>
              <small>{localCap != null ? `人均上限 ${formatCurrency(localCap / travelers)}` : "按当前预留估算"}</small>
            </div>
            <div className="budget-stat">
              <span className="eyebrow">日均 · {days} 天</span>
              <strong>{formatCurrency(perDayMin)}–{formatCurrency(perDayMax)}</strong>
              <small>{localCap != null ? `日均上限 ${formatCurrency(localCap / days)}` : "按当前预留估算"}</small>
            </div>
            <div className={cx("budget-stat", "budget-stat--remaining", mood && `is-${mood}`)}>
              <span className="eyebrow">剩余 · 本机试算</span>
              {remaining && localCap != null ? (
                <>
                  <strong>
                    {remaining.min >= 0 ? formatCurrency(remaining.min) : `−${formatCurrency(Math.abs(remaining.min))}`}
                    {remaining.min < 0 && remaining.max > 0 ? " 到 " : "–"}
                    {formatCurrency(remaining.max)}
                  </strong>
                  <small>
                    {mood === "safe"
                      ? "即使按预留上限也还有余量"
                      : mood === "tight"
                        ? "上限落在预留区间内，可能刚好或超支"
                        : "上限低于当前预留下限，需要压下某项支出"}
                  </small>
                </>
              ) : (
                <>
                  <strong className="budget-stat__pending">设置上限后计算</strong>
                  <small>目前预算上限仍为未确认；不展示假的剩余金额。</small>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="budget-breakdown" aria-labelledby="budget-breakdown-title">
          <div className="module-section-head">
            <div>
              <p className="eyebrow">WHERE IT GOES</p>
              <h2 id="budget-breakdown-title">预计分布</h2>
            </div>
            <p>条形按预估区间中值计算，只用于看结构，不是精确占比。待核实分类不参与比例。</p>
          </div>
          <div className="budget-chart-layout">
            <div className="budget-chart">
              <div className="budget-chart__labels">
                <span>{formatCurrency(plannedMin)}</span>
                <span>预计 {formatCurrency(plannedMax)}</span>
              </div>
              <div
                className="budget-bar"
                role="img"
                aria-label={`预计预算分布：${midpointByCategory
                  .filter((category) => category.midpoint > 0)
                  .map((category) => `${category.label} ${Math.round((category.midpoint / totalMidpoint) * 100)}%`)
                  .join("，")}`}
              >
                {midpointByCategory
                  .filter((category) => category.midpoint > 0)
                  .map((category) => (
                    <span
                      key={category.id}
                      style={{
                        width: `${(category.midpoint / totalMidpoint) * 100}%`,
                        background: CATEGORY_COLORS[category.id],
                      }}
                      title={`${category.label} ${formatCurrency(category.min)}–${formatCurrency(category.max)}`}
                    />
                  ))}
              </div>
              <div className="budget-chart__caption">
                <span>0</span>
                <span>按区间中值归一</span>
              </div>
            </div>
            <div className="budget-legend">
              {midpointByCategory.map((category) => (
                <div className="budget-legend__item" key={category.id}>
                  <span className="budget-legend__swatch" style={{ background: CATEGORY_COLORS[category.id] }} aria-hidden />
                  <div>
                    <strong>{category.label}</strong>
                    <small>
                      {category.estimateCount > 0
                        ? `${formatCurrency(category.min)}–${formatCurrency(category.max)}`
                        : "待核实"}
                      {category.pendingCount > 0 && category.estimateCount > 0 ? ` · 另 ${category.pendingCount} 项待核实` : ""}
                    </small>
                  </div>
                  <span className="budget-legend__pct">
                    {category.midpoint > 0 ? `${Math.round((category.midpoint / totalMidpoint) * 100)}%` : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="budget-lines-section" aria-labelledby="budget-lines-title">
          <div className="module-section-head">
            <div>
              <p className="eyebrow">LEDGER</p>
              <h2 id="budget-lines-title">预算行</h2>
            </div>
            <p>当前没有任何已预订或实际消费记录；没有凭证或确认时不填假数字。</p>
          </div>

          <div className="budget-kind-tabs" role="tablist" aria-label="预算类型">
            {KIND_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={kind === item.id}
                className={cx("budget-kind-tab", kind === item.id && "is-active")}
                onClick={() => setKind(item.id)}
              >
                <span>{item.label}</span>
                <small>{kindCounts[item.id]} 笔 · {item.helper}</small>
              </button>
            ))}
          </div>

          {visibleKindLines.length > 0 ? (
            <div className="budget-lines">
              {visibleKindLines.map((line) => (
                <article className="budget-line" key={line.id} data-budget-line={line.id}>
                  <span className="budget-line__color" style={{ background: CATEGORY_COLORS[line.category] }} aria-hidden />
                  <div className="budget-line__main">
                    <div className="budget-line__top">
                      <span className="budget-line__cat">{CATEGORY_SHORT[line.category]}</span>
                      <StatusBadge tone={line.status === "pending" ? "warning" : line.status === "estimate" ? "terra" : "forest"}>
                        {line.status === "pending" ? "待核实" : line.status === "estimate" ? "估算" : "已确认"}
                      </StatusBadge>
                    </div>
                    <h3>{line.title}</h3>
                    <p>{line.note}</p>
                  </div>
                  <strong className={cx("budget-line__amount", line.status === "pending" && "is-pending")}>
                    {lineAmount(line)}
                  </strong>
                </article>
              ))}
            </div>
          ) : (
            <div className="budget-empty">
              <WalletCards size={22} strokeWidth={1.5} aria-hidden />
              <div>
                <strong>还没有{kind === "booked" ? "已预订" : "实际"}消费。</strong>
                <p>等你们完成预订或真实付款，再把有凭证的金额记进结构化数据；这里不会自行编造记录。</p>
              </div>
            </div>
          )}
        </section>

        <p className="module-footnote">
          预算上限（{budget.capStatus === "undecided" ? "未确认" : budget.capStatus}）：budget.json 的 cap = {budget.cap == null ? "null" : formatCurrency(budget.cap)}。
          当前页面输入的上限仅保存在此浏览器；数据基准更新日期 {budget.updatedAt}。
        </p>
      </div>
    </PlannerPageShell>
  );
}
