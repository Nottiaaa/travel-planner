import { ArrowUpRight, BookOpen, Database, Image as ImageIcon, ShieldCheck } from "lucide-react";
import { collectSources, baseTripsFile, getTripBundle, REPO_BLOB_URL, REPO_URL } from "../lib/data";
import { sourceTypeLabels } from "../lib/format";
import { Modal } from "./Modal";
import { StatusBadge } from "./StatusBadge";

const LEGEND = [
  { label: "官方来源", tone: "forest" as const, text: "政府、场馆或官方公众号；仍需以出发前公告为准。" },
  { label: "二手参考", tone: "sage" as const, text: "旅行平台与本地指南，已标明可能变化。" },
  { label: "待核实", tone: "warning" as const, text: "不把猜测写成事实；保留原问题给下一步调研。" },
  { label: "估算", tone: "terra" as const, text: "仅是预算预留，不是商家报价。" },
];

export function SourcesDialog({
  open,
  onClose,
  slug,
}: {
  open: boolean;
  onClose: () => void;
  slug: string;
}) {
  const bundle = getTripBundle(slug);
  if (!open || !bundle) return null;
  const { sources, images } = collectSources(bundle);
  const summary = baseTripsFile.trips.find((trip) => trip.slug === slug);

  return (
    <Modal open={open} onClose={onClose} eyebrow="DATA & SOURCES" title="数据状态与来源" size="lg">
      <div className="sources-intro">
        <div className="sources-intro__icon" aria-hidden>
          <ShieldCheck size={22} strokeWidth={1.6} />
        </div>
        <div>
          <p>
            本页的旅行数据来自结构化 JSON。所有重要信息都保留了来源和核实日期；没有来源的内容明确标成待核实。
          </p>
          <p className="sources-intro__meta">
            最近更新：{bundle.overview.updatedAt} · JSON Schema 校验与语义校验在部署前运行。
          </p>
        </div>
      </div>

      <div className="sources-legend" aria-label="信息状态说明">
        {LEGEND.map((item) => (
          <div key={item.label} className="sources-legend__item">
            <StatusBadge tone={item.tone}>{item.label}</StatusBadge>
            <p>{item.text}</p>
          </div>
        ))}
      </div>

      <section className="sources-section" aria-labelledby="sources-list-title">
        <div className="sources-section__head">
          <h3 id="sources-list-title">
            <BookOpen size={16} aria-hidden /> 地点与事实来源
          </h3>
          <span>{sources.length} 条</span>
        </div>
        <ul className="sources-list">
          {sources.map(({ source, places }) => (
            <li key={source.id} className="sources-item">
              <div className="sources-item__top">
                <span className="sources-item__type">{sourceTypeLabels[source.type] ?? "来源"}</span>
                <span className="sources-item__date">查阅 {source.accessedAt}</span>
              </div>
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="sources-item__title">
                {source.title} <ArrowUpRight size={14} aria-hidden />
              </a>
              <p className="sources-item__meta">
                {source.publisher} · 用于：{Array.from(new Set(places)).join("、")}
                {source.publishedAt ? ` · 发布 ${source.publishedAt}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="sources-section" aria-labelledby="sources-routes-title">
        <div className="sources-section__head">
          <h3 id="sources-routes-title">
            <Database size={16} aria-hidden /> 地图、路线与图片来源
          </h3>
        </div>
        <dl className="sources-facts">
          <div>
            <dt>底图</dt>
            <dd>
              OpenStreetMap 标准瓦片，由浏览器端滤镜调成低饱和的纸感地图；地图数据 © OpenStreetMap contributors。
            </dd>
          </div>
          <div>
            <dt>坐标</dt>
            <dd>
              JSON 中统一保存 WGS84。高德链接在生成时转换为 GCJ-02；Google Maps 使用 WGS84。地图与路线不做错误混用。
            </dd>
          </div>
          <div>
            <dt>路线</dt>
            <dd>
              FOSSGIS OSRM（routed-foot / routed-car）于 2026-12-26 计算并静态保存。耗时为路网估算，不含实时路况、候车与排队。公交、地铁、铁路、轮渡未核实的部分没有画成路线。
            </dd>
          </div>
          <div>
            <dt>路线状态</dt>
            <dd>本页是草案：路线使用点线显示；正式方案确认为实线。只有已计算或已确认的路线才会绘制几何。</dd>
          </div>
        </dl>
        <ul className="photo-credits">
          {images.map(({ photo, places }) => (
            <li key={photo.src}>
              <ImageIcon size={14} aria-hidden />
              <span>
                {places.join("、")} —{" "}
                <a href={photo.credit.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {photo.credit.author}
                </a>{" "}
                ·{" "}
                <a href={photo.credit.licenseUrl} target="_blank" rel="noopener noreferrer">
                  {photo.credit.license}
                </a>
              </span>
            </li>
          ))}
          {summary?.coverCredit && (
            <li>
              <ImageIcon size={14} aria-hidden />
              <span>
                首页封面 —{" "}
                <a href={summary.coverCredit.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {summary.coverCredit.author}
                </a>{" "}
                ·{" "}
                <a href={summary.coverCredit.licenseUrl} target="_blank" rel="noopener noreferrer">
                  {summary.coverCredit.license}
                </a>
              </span>
            </li>
          )}
        </ul>
      </section>

      <div className="sources-footer">
        <p>
          数据文件与结构说明位于{" "}
          <a href={`${REPO_BLOB_URL}/data/trips/${slug}/places.json`} target="_blank" rel="noopener noreferrer">
            data/trips/{slug}
          </a>
          。完整仓库：
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            {REPO_URL.replace("https://", "")}
          </a>
          。
        </p>
      </div>
    </Modal>
  );
}
