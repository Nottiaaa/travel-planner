import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Smartphone } from "lucide-react";
import { Brand } from "../components/Brand";
import { ThemeToggle } from "../components/ThemeToggle";
import { MobileTripApp, type ExecutionClock } from "../mobile/MobileTripApp";
import { getTripBundle } from "../lib/data";
import { useTrips } from "../lib/store";
import { zonedClock } from "../lib/format";
import { useLocalItinerary } from "../lib/useLocalItinerary";

function MissingExecution({ message }: { message: string }) {
  return (
    <div className="empty-trip-page">
      <header className="empty-trip-page__header">
        <Brand />
        <Link to="/" className="btn btn--secondary btn--small">
          <ArrowLeft size={15} strokeWidth={1.7} aria-hidden /> 旅行首页
        </Link>
      </header>
      <main className="empty-trip-page__body">
        <p className="eyebrow">EXECUTION MODE</p>
        <h1>执行页面暂不可用。</h1>
        <p>{message}</p>
        <Link to="/" className="btn btn--primary">
          返回旅行首页
        </Link>
      </main>
    </div>
  );
}

export function ExecutionPage() {
  const { slug = "" } = useParams();
  const { trips } = useTrips();
  const [searchParams] = useSearchParams();
  const [tick, setTick] = useState(() => Date.now());
  const trip = trips.find((item) => item.slug === slug) ?? null;
  const baseBundle = getTripBundle(slug);
  const localItinerary = useLocalItinerary(
    slug,
    baseBundle?.itinerary ?? null,
    baseBundle?.routes.segments ?? [],
  );
  const bundle = useMemo(
    () =>
      baseBundle
        ? { ...baseBundle, itinerary: localItinerary.itinerary ?? baseBundle.itinerary }
        : null,
    [baseBundle, localItinerary.itinerary],
  );
  const isPreviewRequest = searchParams.get("preview") === "1" || searchParams.has("at");

  useEffect(() => {
    if (isPreviewRequest) return;
    const timer = window.setInterval(() => setTick(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [isPreviewRequest]);

  const executionClock = useMemo<ExecutionClock | null>(() => {
    if (!bundle) return null;
    if (isPreviewRequest) {
      const at = searchParams.get("at") ?? `${bundle.overview.dates.start}T17:20:00+08:00`;
      const instant = new Date(at);
      if (Number.isNaN(instant.getTime())) return null;
      const clock = zonedClock(instant);
      if (!bundle.itinerary.days.some((day) => day.date === clock.date)) return null;
      return { ...clock, isPreview: true };
    }
    const now = zonedClock(new Date(tick));
    if (!bundle.itinerary.days.some((day) => day.date === now.date)) return null;
    return { ...now, isPreview: false };
  }, [bundle, isPreviewRequest, searchParams, tick]);

  if (!trip) return <MissingExecution message="没有找到这趟旅行。它可能尚未创建，或者链接有误。" />;
  if (!bundle) {
    return (
      <MissingExecution message="这趟旅行还是本地新建的摘要，尚未拥有结构化的行程、地点和路线数据。请先让 AI 按仓库规范建立 data/trips/<slug>/ 档案，再执行部署。" />
    );
  }

  return (
    <div className="execution-page">
      <div className="execution-stage">
        <aside className="execution-stage__aside">
          <div className="execution-stage__brand">
            <Brand />
            <ThemeToggle />
          </div>
          <div className="execution-stage__copy">
            <p className="eyebrow">EXECUTION MODE / MOBILE FIRST</p>
            <h1>
              把计划收进口袋，
              <br />
              只留下此刻。
            </h1>
            <p>
              旅行开始后，执行模式按手机重新组织：当前活动、下一站、倒计时、一键导航、今日待办和备用活动，都放在单手可触达的位置。
            </p>
            <ul>
              <li>当前日期与时间始终在最上面。</li>
              <li>下一站地址和导航是拇指区的主要动作。</li>
              <li>只显示今天的执行信息，不把酒店比较和调研过程塞进手机。</li>
              <li>首次加载后，核心行程由 Service Worker 缓存；断网时仍能查看已加载的地址、时间与待办。</li>
            </ul>
          </div>
          <div className="execution-stage__footer">
            <p>
              {executionClock?.isPreview
                ? "当前显示的是演示时钟：2026 年 12 月 31 日 17:20。它用来确认设计，不代表实时状态。"
                : executionClock
                  ? "执行模式正在使用亚洲/上海时区的当前时间。"
                  : "当前日期不在旅行日期内。执行模式会等旅行开始后自动接管，现在可以先预览草案。"}
            </p>
            <div className="execution-stage__links">
              <Link to={`/trips/${slug}`} className="text-button">
                <ArrowLeft size={15} strokeWidth={1.8} aria-hidden /> 回到规划工作台
              </Link>
              <Link to="/" className="text-button">
                全部旅行
                <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden />
              </Link>
            </div>
          </div>
        </aside>

        <div className="execution-device">
          <div className="execution-device__bar">
            <span>
              <Smartphone size={14} strokeWidth={1.7} aria-hidden /> EXECUTION PREVIEW
            </span>
            <span>390 × 844</span>
          </div>
          <div className="execution-device__screen">
            <MobileTripApp
              trip={trip}
              bundle={bundle}
              mode="execution"
              initialTab="overview"
              executionClock={executionClock}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
