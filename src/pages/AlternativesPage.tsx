import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  Check,
  CircleHelp,
  RotateCcw,
  TriangleAlert,
  X,
} from "lucide-react";
import { Modal } from "../components/Modal";
import { PlannerPageShell } from "../components/PlannerPageShell";
import { PlannerUnavailable } from "../components/PlannerUnavailable";
import { StatusBadge } from "../components/StatusBadge";
import { MapSurface } from "../map/MapSurface";
import { getTripBundle } from "../lib/data";
import { useTrips } from "../lib/store";
import { useStoredState } from "../lib/useStoredState";
import { cx } from "../lib/cx";
import { formatDateCN, formatMinutes, formatStay, weekdayOf } from "../lib/format";
import {
  getAlternativeMetrics,
  rankAlternatives,
  resolveAlternativeDays,
  weightedScore,
} from "../lib/extensions";
import type {
  Alternative,
  AlternativeCriterionId,
  AlternativeWeights,
} from "../types/travel";

function totalWeight(weights: AlternativeWeights): number {
  return Object.values(weights).reduce((sum, value) => sum + value, 0);
}

function stopName(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function AlternativeMetricsRow({ alternative }: { alternative: ReturnType<typeof getAlternativeMetrics> }) {
  return (
    <dl className="alt-metrics">
      <div>
        <dt>交通总耗时</dt>
        <dd>{formatMinutes(alternative.transportMinutes)}</dd>
      </div>
      <div>
        <dt>有效游玩</dt>
        <dd>{formatMinutes(alternative.stayMinutes)}</dd>
      </div>
      <div>
        <dt>自由安排 · 08–22 时</dt>
        <dd>{formatMinutes(alternative.freeWindowMinutes)}</dd>
      </div>
      <div>
        <dt>停留节点</dt>
        <dd>{alternative.stopCount} 个</dd>
      </div>
    </dl>
  );
}

function ScoreCell({ value }: { value: number }) {
  return <span className="alt-score-cell">{value.toFixed(1)}</span>;
}

export function AlternativesPage() {
  const { slug = "" } = useParams();
  const { trips } = useTrips();
  const trip = trips.find((item) => item.slug === slug) ?? null;
  const bundle = getTripBundle(slug);
  const [weights, setWeights] = useStoredState<AlternativeWeights>(
    `atlas.alt.weights.v1.${slug}`,
    bundle?.alternatives.defaultWeights ?? { scenery: 30, lodging: 20, transit: 15, night: 10, value: 15, reliability: 10 },
  );
  const [selectedAltId, setSelectedAltId] = useState<string>(() => bundle?.alternatives.alternatives.find((alt) => alt.status === "current")?.id ?? bundle?.alternatives.alternatives[0]?.id ?? "");
  const [localPreferredId, setLocalPreferredId] = useStoredState<string | null>(`atlas.alt.preferred.v1.${slug}`, null);
  const [activeDate, setActiveDate] = useState<string>(bundle?.itinerary.days[0]?.date ?? "");
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const file = bundle?.alternatives;
  const alternatives = file?.alternatives ?? [];
  const selectedAlt = alternatives.find((alt) => alt.id === selectedAltId) ?? alternatives[0] ?? null;
  const metrics = useMemo(
    () => (bundle && selectedAlt ? getAlternativeMetrics(bundle, selectedAlt) : null),
    [bundle, selectedAlt],
  );
  const ranking = useMemo(() => (file ? rankAlternatives(file, weights) : []), [file, weights]);
  const rankById = useMemo(() => new Map(ranking.map((entry, index) => [entry.alternative.id, index + 1])), [ranking]);
  const total = totalWeight(weights);

  useEffect(() => {
    if (!selectedAlt) return;
    if (!selectedAlt.days.some((day) => day.date === activeDate)) {
      setActiveDate(selectedAlt.days[0]?.date ?? "");
    }
  }, [selectedAlt, activeDate]);

  if (!trip) return <PlannerUnavailable title="没有找到这趟旅行。" message="它可能尚未创建，或链接有误。" />;
  if (!bundle || !file || !selectedAlt || !metrics) {
    return (
      <PlannerUnavailable
        title="还没有候选方案。"
        message="这趟旅行尚未建立结构化的 alternatives.json。请先补齐候选方案数据与校验。"
      />
    );
  }

  const selectedDay = metrics.days.find((day) => day.date === activeDate) ?? metrics.days[0];
  const usedRoutes = bundle.routes.segments.filter((segment) =>
    metrics.days.some((day) => day.items.some((item) => item.incomingRouteId === segment.id)),
  );
  const dayRoutes = usedRoutes.filter((segment) => segment.day === selectedDay?.date);
  const selectedHotelNames = selectedAlt.hotelIds
    .map((hotelId) => bundle.hotels.hotels.find((hotel) => hotel.id === hotelId)?.name)
    .filter(Boolean) as string[];
  const selectedDayMetrics = selectedDay
    ? (() => {
        // Per-day numbers use the same formula as the shared helpers.
        const single = { ...selectedAlt, days: selectedAlt.days.filter((day) => day.date === selectedDay.date) };
        return getAlternativeMetrics(bundle, single);
      })()
    : null;

  const effectiveBundle = {
    ...bundle,
    routes: { ...bundle.routes, segments: usedRoutes },
    itinerary: {
      ...bundle.itinerary,
      name: selectedAlt.name,
      status: "draft" as const,
      days: metrics.days,
    },
  };

  const selectAlt = (alt: Alternative) => {
    setSelectedAltId(alt.id);
    setSelectedPlaceId(null);
    setActiveDate(alt.days[0]?.date ?? activeDate);
  };

  const resetWeights = () => setWeights(bundle.alternatives.defaultWeights);

  const changeWeight = (id: AlternativeCriterionId, value: number) => {
    setWeights((previous) => ({ ...previous, [id]: value }));
  };

  return (
    <PlannerPageShell trip={trip} active="alternatives">
      <div className="module-container">
        <header className="module-hero module-hero--compact alternatives-hero">
          <div>
            <p className="eyebrow">候选方案 · {alternatives.length} 套 · AI 初评</p>
            <h1>没有完美方案，只有你们更在意的取舍。</h1>
            <p className="module-hero__lede">{bundle.alternatives.scoreNote}</p>
          </div>
        </header>

        <section className="alt-weight-panel" aria-labelledby="alt-weight-title">
          <div className="alt-weight-panel__head">
            <h2 id="alt-weight-title">权重</h2>
            <button type="button" className="text-button" onClick={resetWeights}>
              <RotateCcw size={14} strokeWidth={1.7} aria-hidden /> 重置
            </button>
          </div>
          <div className="alt-weights">
            {bundle.alternatives.criteria.map((criterion) => (
              <label className="alt-weight" key={criterion.id} title={criterion.description}>
                <span className="alt-weight__top">
                  <strong>{criterion.label}</strong>
                  <span>{weights[criterion.id]}</span>
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={weights[criterion.id]}
                  aria-label={`${criterion.label}权重`}
                  onChange={(event) => changeWeight(criterion.id, Number(event.target.value))}
                />
              </label>
            ))}
          </div>
          {total === 0 && (
            <p className="alt-weight-warning" role="status">
              六项权重都是 0。请至少调高一项，或重置。
            </p>
          )}
        </section>

        <section aria-labelledby="alt-cards-title">
          <div className="module-section-head">
            <div>
              <h2 id="alt-cards-title">三套方案</h2>
            </div>
          </div>
          <div className="alt-cards">
            {file.alternatives.map((alt) => {
              const score = weightedScore(alt.scores, weights);
              const altMetrics = getAlternativeMetrics(bundle, alt);
              const isSelected = alt.id === selectedAlt.id;
              return (
                <article key={alt.id} className={cx("alt-card", isSelected && "is-selected")}>
                  <div className="alt-card__top">
                    <span className="alt-card__letter">{alt.letter}</span>
                    <span className="alt-card__badges">
                      {alt.status === "current" && <StatusBadge tone="forest">当前草案</StatusBadge>}
                      {localPreferredId === alt.id && <StatusBadge tone="warning">本机首选</StatusBadge>}
                      <span className={cx("alt-rank", rankById.get(alt.id) === 1 && "is-first")}>
                        #{rankById.get(alt.id) ?? "—"}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="alt-card__title-button"
                    onClick={() => selectAlt(alt)}
                    aria-pressed={isSelected}
                  >
                    {alt.name}
                    <ArrowRight className="alt-card__title-arrow" size={17} strokeWidth={1.7} aria-hidden />
                  </button>
                  <p className="alt-card__tagline">{alt.tagline}</p>
                  <div className="alt-card__score">
                    <strong>{total > 0 ? score.toFixed(2) : "—"}</strong>
                    <span>/ 10 加权分</span>
                  </div>
                  <dl className="alt-card__quick">
                    <div><dt>停留</dt><dd>{formatStay(altMetrics.stayMinutes)}</dd></div>
                    <div><dt>交通</dt><dd>{formatMinutes(altMetrics.transportMinutes)}</dd></div>
                    <div><dt>自由安排</dt><dd>{formatMinutes(altMetrics.freeWindowMinutes)}</dd></div>
                  </dl>
                </article>
              );
            })}
          </div>
        </section>

        <section className="alt-detail-layout" aria-label={`${selectedAlt.name} 的完整路线`}>
          <div className="alt-detail-column">
            <div className="alt-detail-head">
              <div>
                <p className="eyebrow">方案 {selectedAlt.letter}</p>
                <h2>{selectedAlt.name}</h2>
                <p className="alt-detail-desc">{selectedAlt.description}</p>
              </div>
              <button
                type="button"
                className={cx("btn", "btn--small", localPreferredId === selectedAlt.id ? "btn--secondary" : "btn--primary")}
                onClick={() => setConfirmOpen(true)}
              >
                {localPreferredId === selectedAlt.id ? "已是本机首选" : "设为本机首选"}
              </button>
            </div>

            <AlternativeMetricsRow alternative={metrics} />

            <div className="alt-facts-line">
              <span>
                <BedDouble size={14} strokeWidth={1.7} aria-hidden /> 住宿片区：{selectedAlt.stayArea}
              </span>
              <Link to={`/trips/${trip.slug}/hotels`} className="text-button">
                候选：{selectedHotelNames.join(" / ") || "去住宿页查看"}
                <ArrowRight size={14} strokeWidth={1.8} aria-hidden />
              </Link>
            </div>
            <p className="alt-budget-ref">
              <CircleHelp size={13} strokeWidth={1.7} aria-hidden /> 共用预算预留，未单独核价 ·
              <Link to={`/trips/${trip.slug}/budget`}> 预算页</Link>
            </p>

            <div className="alt-days" role="tablist" aria-label="选择方案的日期">
              {metrics.days.map((day, index) => (
                <button
                  key={day.date}
                  type="button"
                  role="tab"
                  aria-selected={selectedDay?.date === day.date}
                  className={cx("alt-day-tab", selectedDay?.date === day.date && "is-active")}
                  onClick={() => {
                    setActiveDate(day.date);
                    setSelectedPlaceId(null);
                  }}
                  style={{ "--day-color": day.color } as CSSProperties}
                >
                  <span>{day.label}</span>
                  <strong>{formatDateCN(day.date)} · {weekdayOf(day.date)}</strong>
                  <small>{day.theme}</small>
                </button>
              ))}
            </div>

            {selectedDay && (
              <div className="alt-day-panel">
                <div className="alt-day-panel__head">
                  <div>
                    <span className="eyebrow">{selectedDay.label} · {formatDateCN(selectedDay.date, true)}</span>
                    <h3>{selectedDay.theme}</h3>
                    <p>{selectedDay.summary}</p>
                  </div>
                  {selectedDayMetrics && (
                    <div className="alt-day-panel__stats">
                      <span>{selectedDayMetrics.stopCount} 站</span>
                      <span>{formatMinutes(selectedDayMetrics.transportMinutes)} 交通</span>
                    </div>
                  )}
                </div>
                <ol className="alt-day-stops">
                  {selectedDay.items.map((item, index) => (
                    <li key={item.id}>
                      <span className="alt-day-stops__no">{stopName(index)}</span>
                      <span className="alt-day-stops__time">{item.start}–{item.end}</span>
                      <span className="alt-day-stops__copy">
                        <strong>{item.title}</strong>
                        <small>{item.activity}</small>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="alt-proscons">
              <div className="alt-proscons__col">
                <h3><Check size={15} strokeWidth={2} aria-hidden /> 优点</h3>
                <ul>{selectedAlt.pros.map((pro) => <li key={pro}>{pro}</li>)}</ul>
              </div>
              <div className="alt-proscons__col">
                <h3><X size={15} strokeWidth={2} aria-hidden /> 缺点</h3>
                <ul>{selectedAlt.cons.map((con) => <li key={con}>{con}</li>)}</ul>
              </div>
              <div className="alt-proscons__col alt-proscons__col--warn">
                <h3><TriangleAlert size={15} strokeWidth={1.9} aria-hidden /> 潜在风险</h3>
                <ul>{selectedAlt.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul>
              </div>
              <div className="alt-proscons__col">
                <h3><CircleHelp size={15} strokeWidth={1.9} aria-hidden /> 待核实</h3>
                <ul>{selectedAlt.pending.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </div>
          </div>

          <aside className="alt-map-column" aria-label={`${selectedAlt.name} 路线地图`}>
            <div className="alt-map-head">
              <div>
                <h2>方案路线</h2>
              </div>
              <StatusBadge tone="warning">草案</StatusBadge>
            </div>
            <div className="alt-map">
              <MapSurface
                bundle={effectiveBundle}
                activeDate={selectedDay?.date ?? activeDate}
                selectedPlaceId={selectedPlaceId}
                onSelectPlace={setSelectedPlaceId}
                favoriteIds={new Set()}
                onToggleFavorite={() => undefined}
                variant="workbench"
                fitKeySuffix={`${selectedAlt.id}-${selectedDay?.date}`}
              />
            </div>
          </aside>
        </section>
        <p className="module-footnote">{bundle.alternatives.freeTimeDefinition}</p>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        eyebrow="LOCAL PREFERENCE ONLY"
        title="设为本机第一选择？"
        size="sm"
      >
        <div className="alt-confirm">
          <p>
            把 <strong>{selectedAlt.letter} · {selectedAlt.name}</strong> 记为这台设备的首选。不会改正式行程或 GitHub 数据。
          </p>
          <p className="form-hint">
            正式采用前，需要你们确认，再更新数据并提交。
          </p>
          <div className="modal__actions">
            <button type="button" className="btn btn--secondary" onClick={() => setConfirmOpen(false)}>取消</button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setLocalPreferredId(selectedAlt.id);
                setConfirmOpen(false);
              }}
            >
              确认本机首选
            </button>
          </div>
        </div>
      </Modal>
    </PlannerPageShell>
  );
}
