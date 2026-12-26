import { Fragment, useCallback, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Database,
  Info,
  MapPin,
  Pencil,
  Plus,
  TriangleAlert,
  Users,
  WalletCards,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { Modal } from "../components/Modal";
import { ThemeToggle } from "../components/ThemeToggle";
import { StatusBadge, badgeToneForTripStatus } from "../components/StatusBadge";
import { TripFormDialog } from "../components/TripFormDialog";
import { SourcesDialog } from "../components/SourcesDialog";
import { ToastStack, type ToastMessage } from "../components/Toast";
import { assetUrl, getTripBundle, REPO_BLOB_URL, REPO_URL } from "../lib/data";
import { useTrips } from "../lib/store";
import { useStoredState } from "../lib/useStoredState";
import {
  formatDateRange,
  tripStatusLabels,
} from "../lib/format";
import { dateRangeDays } from "../lib/time";
import type { TripDraftInput, TripSummary } from "../types/travel";

interface DialogState {
  open: boolean;
  mode: "create" | "edit";
  tripId?: string;
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function coverFor(trip: TripSummary): string | null {
  return trip.coverImage ? assetUrl(trip.coverImage) : null;
}

function heroTitleLines(subtitle: string): string[] {
  const splitAt = subtitle.indexOf("，");
  if (splitAt === -1) return [subtitle];
  return [subtitle.slice(0, splitAt + 1), subtitle.slice(splitAt + 1)];
}

function TripCover({ trip, className }: { trip: TripSummary; className?: string }) {
  const cover = coverFor(trip);
  return cover ? (
    <img className={className} src={cover} alt={trip.coverAlt || `${trip.destination} 旅行封面`} />
  ) : (
    <div className={`${className ?? ""} trip-cover-empty`} aria-label="尚未设置封面">
      <span className="trip-cover-empty__word">Atlas</span>
      <span className="trip-cover-empty__note">封面待补</span>
    </div>
  );
}

export function HomePage() {
  const { trips, createTrip, updateTrip, setArchived } = useTrips();
  const [dialog, setDialog] = useState<DialogState>({ open: false, mode: "create" });
  const [sourcesSlug, setSourcesSlug] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimers = useRef<number[]>([]);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [showLocalHelp, setShowLocalHelp] = useState(false);

  const activeTrips = useMemo(() => trips.filter((trip) => trip.status !== "archived"), [trips]);
  const archivedTrips = useMemo(() => trips.filter((trip) => trip.status === "archived"), [trips]);
  const featured = useMemo(
    () => activeTrips.find((trip) => trip.slug === "2027-new-year" && getTripBundle(trip.slug)) ?? activeTrips.find((trip) => getTripBundle(trip.slug)) ?? null,
    [activeTrips],
  );
  const bundle = featured ? getTripBundle(featured.slug) : null;
  const overview = bundle?.overview ?? null;
  const sourceSlug = sourcesSlug ?? featured?.slug ?? null;

  const notify = useCallback((text: string, tone: ToastMessage["tone"] = "neutral") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 5000);
    toastTimers.current.push(timer);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const openCreate = () => setDialog({ open: true, mode: "create" });
  const openEdit = (trip: TripSummary) => setDialog({ open: true, mode: "edit", tripId: trip.id });
  const dialogTrip = dialog.tripId ? trips.find((trip) => trip.id === dialog.tripId) ?? null : null;

  const handleSubmit = (input: TripDraftInput) => {
    if (dialog.mode === "create") {
      createTrip(input);
      notify("已在本设备创建旅行。它不会自动同步到其他设备。", "success");
    } else if (dialogTrip) {
      updateTrip(dialogTrip.id, input);
      notify("已更新旅行信息（仅本设备）。", "success");
    }
    setDialog((prev) => ({ ...prev, open: false }));
  };

  const handleArchive = (trip: TripSummary) => {
    setArchived(trip.id, true);
    notify(`已归档「${trip.title}」。可随时在已归档区恢复。`);
  };

  const handleRestore = (trip: TripSummary) => {
    setArchived(trip.id, false);
    notify(`已恢复「${trip.title}」。`, "success");
  };

  const previewHref = (slug: string) => {
    const trip = trips.find((item) => item.slug === slug);
    const day = getTripBundle(slug)?.itinerary.days[0]?.date ?? trip?.startDate ?? "2026-12-31";
    return `/trips/${slug}/execution?preview=1&at=${encodeURIComponent(`${day}T17:20:00+08:00`)}`;
  };

  return (
    <div className="page page-home">
      <header className="site-header">
        <div className="container site-header__inner">
          <Brand />
          <nav className="site-nav" aria-label="页面导航">
            <button type="button" onClick={() => scrollToSection("journeys")}>
              旅行档案
            </button>
            <button type="button" onClick={() => scrollToSection("decisions")}>
              正在决定
            </button>
            <Link to="/design">设计系统</Link>
          </nav>
          <div className="site-header__actions">
            <ThemeToggle />
            {sourceSlug && (
              <button type="button" className="btn btn--quiet btn--header" onClick={() => setSourcesSlug(sourceSlug)}>
                <Database size={15} strokeWidth={1.7} aria-hidden />
                <span>数据与来源</span>
              </button>
            )}
            <button type="button" className="btn btn--primary btn--small site-header__new" onClick={openCreate}>
              <Plus size={16} strokeWidth={2} aria-hidden />
              新建旅行
            </button>
          </div>
        </div>
      </header>

      <main>
        {featured && overview && bundle ? (
          <>
            <section className="home-hero container" aria-labelledby="home-hero-title">
              <div className="home-hero__copy">
                <div className="home-hero__kicker">
                  <span className="eyebrow">JOURNEY FILE 01 / 2027 NEW YEAR</span>
                  <span className="draft-mark">草案</span>
                </div>
                <h1 id="home-hero-title" className="home-hero__title">
                  {heroTitleLines(overview.subtitle).map((line, index) => (
                    <Fragment key={line}>
                      {index > 0 && <br />}
                      {line}
                    </Fragment>
                  ))}
                </h1>
                <p className="home-hero__english">{overview.englishSubtitle}</p>
                <p className="home-hero__lede">{overview.intro}</p>
                <div className="home-hero__actions">
                  <Link className="btn btn--primary btn--hero" to={`/trips/${featured.slug}`}>
                    打开规划工作台
                    <ArrowUpRight size={17} strokeWidth={1.9} aria-hidden />
                  </Link>
                  <Link className="btn btn--text btn--hero-text" to={previewHref(featured.slug)}>
                    看看执行预览
                    <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
                  </Link>
                </div>

                <dl className="home-hero__meta">
                  <div>
                    <dt>日期 · 未确认</dt>
                    <dd>
                      {formatDateRange(featured.startDate, featured.endDate)}
                      <small>{featured.datesStatus === "proposed" ? "拟定" : tripStatusLabels[featured.status]}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>同行</dt>
                    <dd>{featured.travelers.label}</dd>
                  </div>
                  <div>
                    <dt>预算</dt>
                    <dd>{featured.budget.label}</dd>
                  </div>
                  <div>
                    <dt>规划进度</dt>
                    <dd className="home-hero__progress-value">
                      <span>{featured.progress.percent}%</span>
                      <span className="progress-line" aria-hidden>
                        <span style={{ width: `${featured.progress.percent}%` }} />
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              <figure className="home-hero__visual">
                <div className="home-hero__frame">
                  <TripCover trip={featured} className="home-hero__image" />
                  <div className="home-hero__image-top">
                    <span>
                      <MapPin size={13} strokeWidth={1.8} aria-hidden /> 珠海 · 候选目的地
                    </span>
                    <span>2026 — 2027</span>
                  </div>
                  <div className="home-hero__image-index" aria-hidden>
                    <span className="home-hero__image-index-number">01</span>
                    <span className="home-hero__image-index-label">封面故事</span>
                  </div>
                </div>
                <figcaption className="home-hero__caption">
                  <div>
                    <span className="eyebrow">COVER STORY</span>
                    <p>日月贝，蓝调时刻。跨年夜的第一张画面。</p>
                  </div>
                  {featured.coverCredit && (
                    <a href={featured.coverCredit.sourceUrl} target="_blank" rel="noopener noreferrer">
                      图 / {featured.coverCredit.author}
                    </a>
                  )}
                </figcaption>
              </figure>
            </section>

            <section className="home-decisions container" id="decisions" aria-labelledby="decisions-title">
              <header className="section-heading">
                <div>
                  <p className="eyebrow">OPEN DECISIONS · 04</p>
                  <h2 id="decisions-title">出发之前，先把这四件事说清楚。</h2>
                </div>
                <p className="section-heading__lead">
                  网站不替你们做决定，只把选项、代价与待核实的事摆在桌面上。
                </p>
              </header>
              <div className="decision-strip">
                {overview.decisions.map((decision, index) => (
                  <article className="decision" key={decision.id}>
                    <div className="decision__top">
                      <span className="decision__number">{String(index + 1).padStart(2, "0")}</span>
                      <StatusBadge tone="warning">待确认</StatusBadge>
                    </div>
                    <h3>{decision.title}</h3>
                    {decision.detail && <p>{decision.detail}</p>}
                    <span className="decision__owner">{decision.owner}</span>
                  </article>
                ))}
              </div>
            </section>

            <section className="home-journeys container" id="journeys" aria-labelledby="journeys-title">
              <header className="section-heading section-heading--journeys">
                <div>
                  <p className="eyebrow">JOURNEY INDEX</p>
                  <h2 id="journeys-title">旅行档案</h2>
                </div>
                <p className="section-heading__lead">
                  {activeTrips.length} 个进行中{archivedTrips.length > 0 ? ` · ${archivedTrips.length} 个已归档` : ""}
                </p>
              </header>

              <div className="trip-index">
                {activeTrips.map((trip, index) => {
                  const tripBundle = getTripBundle(trip.slug);
                  const nights = Math.max(0, dateRangeDays(trip.startDate, trip.endDate) - 1);
                  return (
                    <article className="trip-row" key={trip.id} aria-labelledby={`trip-row-${trip.id}`}>
                      <Link to={`/trips/${trip.slug}`} className="trip-row__cover-link" aria-label={`打开 ${trip.title} 的规划工作台`}>
                        <TripCover trip={trip} className="trip-row__cover" />
                      </Link>
                      <div className="trip-row__main">
                        <div className="trip-row__meta">
                          <span className="eyebrow">FILE {String(index + 1).padStart(2, "0")} · {trip.destination}</span>
                          <StatusBadge tone={badgeToneForTripStatus(trip.status)}>{tripStatusLabels[trip.status] ?? trip.status}</StatusBadge>
                        </div>
                        <h3 id={`trip-row-${trip.id}`} className="trip-row__title">
                          <Link to={`/trips/${trip.slug}`}>{trip.title}</Link>
                        </h3>
                        <p className="trip-row__summary">{trip.summary}</p>
                        <div className="trip-row__facts">
                          <span>
                            <CalendarDays size={14} strokeWidth={1.7} aria-hidden />
                            {formatDateRange(trip.startDate, trip.endDate)}
                            <small>{nights} 晚 · {trip.datesStatus === "proposed" ? "拟定" : "已确认"}</small>
                          </span>
                          <span>
                            <Users size={14} strokeWidth={1.7} aria-hidden />
                            {trip.travelers.label}
                          </span>
                          <span>
                            <WalletCards size={14} strokeWidth={1.7} aria-hidden />
                            {trip.budget.label}
                          </span>
                        </div>
                        {tripBundle ? (
                          <div className="trip-row__progress">
                            <span>
                              {trip.progress.label} · {trip.progress.percent}%
                            </span>
                            <span className="progress-line" aria-hidden>
                              <span style={{ width: `${trip.progress.percent}%` }} />
                            </span>
                          </div>
                        ) : (
                          <p className="trip-row__local-note">本地新建 · 尚无结构化行程数据</p>
                        )}
                      </div>
                      <div className="trip-row__actions">
                        <Link className="trip-row__open" to={`/trips/${trip.slug}`} aria-label={`打开 ${trip.title} 的规划工作台`}>
                          <span>打开工作台</span>
                          <ArrowUpRight size={16} strokeWidth={1.9} aria-hidden />
                        </Link>
                        <div className="trip-row__small-actions">
                          <button type="button" className="text-button" onClick={() => openEdit(trip)}>
                            <Pencil size={14} strokeWidth={1.7} aria-hidden />
                            编辑
                          </button>
                          <button type="button" className="text-button" onClick={() => handleArchive(trip)}>
                            <Archive size={14} strokeWidth={1.7} aria-hidden />
                            归档
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}

                <button type="button" className="trip-row trip-row--new" onClick={openCreate}>
                  <span className="trip-row__plus" aria-hidden>
                    <Plus size={23} strokeWidth={1.5} />
                  </span>
                  <span>
                    <span className="eyebrow">A NEW PAGE</span>
                    <strong>开始下一趟旅行</strong>
                    <small>新建项目只保存在当前设备，不会同步到别处。</small>
                  </span>
                </button>
              </div>

              {archivedTrips.length > 0 && (
                <div className="archived">
                  <button
                    type="button"
                    className="archived__toggle"
                    aria-expanded={archivedOpen}
                    onClick={() => setArchivedOpen((value) => !value)}
                  >
                    <span>已归档 · {archivedTrips.length}</span>
                    <span>{archivedOpen ? "收起" : "展开"}</span>
                  </button>
                  {archivedOpen && (
                    <ul className="archived__list">
                      {archivedTrips.map((trip) => (
                        <li key={trip.id}>
                          <div>
                            <strong>{trip.title}</strong>
                            <span>{trip.destination} · {formatDateRange(trip.startDate, trip.endDate)}</span>
                          </div>
                          <button type="button" className="btn btn--secondary btn--small" onClick={() => handleRestore(trip)}>
                            <ArchiveRestore size={15} strokeWidth={1.7} aria-hidden />
                            恢复
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>

            <section className="home-notes container" aria-label="提醒与后续">
              <div className="home-note home-note--dark">
                <div className="home-note__eyebrow eyebrow">BEFORE YOU BOOK</div>
                <h2>没有被核实的事，不会被写成事实。</h2>
                <p>
                  本页没有把倒计时、烟花、演出、酒店价格或交通班次当成已确认的信息。地图上的路线来自真实路网服务，尚未确认的部分只保留为待核实提示。
                </p>
                <Link to={`/trips/${featured.slug}`} className="home-note__link">
                  逐日检查草案
                  <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
                </Link>
              </div>
              <div className="home-risk-list">
                {overview.risks.slice(0, 3).map((risk) => (
                  <article key={risk.id} className="home-risk">
                    <span className={`risk-dot risk-dot--${risk.level}`} aria-hidden />
                    <div>
                      <div className="home-risk__top">
                        <h3>{risk.title}</h3>
                        <span className="eyebrow">{risk.level === "high" ? "HIGH" : risk.level === "medium" ? "MEDIUM" : "LOW"}</span>
                      </div>
                      <p>{risk.detail}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="home-empty container" aria-labelledby="home-empty-title">
            <p className="eyebrow">A FRESH PAGE</p>
            <h1 id="home-empty-title">
              下一段旅程，
              <br />
              还没有被写下来。
            </h1>
            <p>创建一趟旅行，或者恢复一份已归档的档案。旅行框架已经在这里，接下来由数据和你们做决定。</p>
            <div className="home-empty__actions">
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} strokeWidth={2} aria-hidden />
                新建旅行
              </button>
              {archivedTrips.length > 0 && (
                <button type="button" className="btn btn--secondary" onClick={() => setArchivedOpen(true)}>
                  查看已归档
                </button>
              )}
            </div>
            {activeTrips.length > 0 && (
              <div className="home-empty__trip-list">
                {activeTrips.map((trip) => (
                  <Link key={trip.id} to={`/trips/${trip.slug}`}>
                    {trip.title}
                  </Link>
                ))}
              </div>
            )}
            {archivedTrips.length > 0 && archivedOpen && (
              <ul className="archived__list home-empty__archived">
                {archivedTrips.map((trip) => (
                  <li key={trip.id}>
                    <div>
                      <strong>{trip.title}</strong>
                      <span>{trip.destination} · {formatDateRange(trip.startDate, trip.endDate)}</span>
                    </div>
                    <button type="button" className="btn btn--secondary btn--small" onClick={() => handleRestore(trip)}>
                      <ArchiveRestore size={15} aria-hidden /> 恢复
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div className="site-footer__brand">
            <Brand compact />
            <p>一个由 AI 协助维护的私人旅行决策中心。<br />框架与数据分离，重要信息有来源。</p>
          </div>
          <div className="site-footer__links">
            <button type="button" onClick={() => setShowLocalHelp(true)}>
              <Info size={14} strokeWidth={1.7} aria-hidden /> 本地修改是什么？
            </button>
            <Link to="/design">设计系统</Link>
            <a href={`${REPO_BLOB_URL}/AGENTS.md`} target="_blank" rel="noopener noreferrer">
              AI 维护规范
            </a>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </div>
        </div>
        <div className="container site-footer__base">
          <span>ATLAS / PRIVATE TRAVEL OFFICE</span>
          <span>地图 © OpenStreetMap contributors · 路线数据 FOSSGIS / OSRM</span>
        </div>
      </footer>

      <TripFormDialog
        open={dialog.open}
        mode={dialog.mode}
        trip={dialogTrip}
        onClose={() => setDialog((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSubmit}
      />

      <SourcesDialog open={sourcesSlug !== null} onClose={() => setSourcesSlug(null)} slug={sourceSlug ?? ""} />

      <Modal
        open={showLocalHelp}
        onClose={() => setShowLocalHelp(false)}
        eyebrow="LOCAL VS REMOTE"
        title="本地修改、GitHub 与云端同步的区别"
        size="sm"
      >
        <div className="local-help">
          <p>
            <strong>本地修改：</strong>新建、编辑或归档旅行会存在当前浏览器的 localStorage 里，只在这台设备可见。
          </p>
          <p>
            <strong>GitHub 更新：</strong>修改仓库里的 <code>data/</code> JSON 并推送后，GitHub Actions 会重新校验和部署。所有访问者才会看到新数据。
          </p>
          <p>
            <strong>云端同步：</strong>目前没有账号、后端或多人协作，本地修改不会自动写回 GitHub。这是 Phase 3 才考虑的能力。
          </p>
          <p className="form-hint">
            重要信息以已提交的 JSON 为唯一事实来源。不要在这个公开页面或仓库里放证件、订单号、密钥或私密旅行记录。
          </p>
        </div>
      </Modal>

      <ToastStack messages={toasts} onDismiss={dismissToast} />
    </div>
  );
}
