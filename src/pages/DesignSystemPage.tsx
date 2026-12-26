import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, Compass, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { Brand } from "../components/Brand";
import { ThemeToggle } from "../components/ThemeToggle";
import { StatusBadge } from "../components/StatusBadge";
import { clusterHtml, poiPinHtml, stopPinHtml } from "../map/mapIcons";

const palette = [
  { name: "Paper", varName: "--bg", light: "#F7F6F2", dark: "#111713", role: "页面背景 / 暖纸色" },
  { name: "Surface", varName: "--surface", light: "#FFFEFB", dark: "#18201A", role: "地图面板、抽屉与输入框" },
  { name: "Ink", varName: "--ink", light: "#202822", dark: "#EEF0E8", role: "主要文字 / 深墨绿黑" },
  { name: "Forest", varName: "--brand-fill", light: "#29483C", dark: "#426B56", role: "主品牌色 / 主要动作" },
  { name: "Sage", varName: "--sage", light: "#A8B5A2", dark: "#85977F", role: "辅助色 / 已核实" },
  { name: "Terracotta", varName: "--terra", light: "#C98C6B", dark: "#D79B7A", role: "强调色 / 选中与待确认" },
  { name: "Slate", varName: "--slate", light: "#5F7488", dark: "#8CA2B6", role: "第三天路线 / 冷色标记" },
  { name: "Line", varName: "--line", light: "#DCD9CE", dark: "#2F3B33", role: "细分隔线与卡片边界" },
];

const typeScale = [
  { label: "Display EN / DM Serif Display", sample: "A quieter New Year, by the sea.", className: "ds-type__display" },
  { label: "Hero CN / Noto Sans SC 500", sample: "把跨年夜，留给海风。", className: "ds-type__hero" },
  { label: "Section / Noto Sans SC 500", sample: "出发之前，先把这四件事说清楚。", className: "ds-type__section" },
  { label: "Body / Noto Sans SC 400 · 16px", sample: "用 3 天 2 夜，把跨年夜放到海边：不赶景点，不把行程塞满。", className: "ds-type__body" },
  { label: "Interface / Inter + Noto Sans SC · 12–14px", sample: "DAY 01 · 交通 65 分钟 · 已计算路线", className: "ds-type__interface" },
];

export function DesignSystemPage() {
  return (
    <div className="design-page">
      <header className="design-header">
        <div className="container design-header__inner">
          <Brand />
          <div className="design-header__links">
            <Link to="/" className="text-button">
              <ArrowLeft size={15} strokeWidth={1.8} aria-hidden /> 回到旅行首页
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="container design-main">
        <section className="ds-hero">
          <div>
            <p className="eyebrow">ATLAS DESIGN SYSTEM / v0.1</p>
            <h1>Editorial Atlas</h1>
            <p className="ds-hero__sub">高级旅行杂志的视觉，地图的交互，专业工具的清晰。</p>
          </div>
          <div className="ds-hero__note">
            <p>
              这套设计语言服务于一个私人旅行决策中心：地图和数据是主角，摄影提供情绪，排版负责把复杂的事说清楚。
              它不是后台管理系统，也不是旅游攻略门户。
            </p>
            <div className="ds-hero__principles">
              <span>真实地图不做背景装饰</span>
              <span>单一强调色</span>
              <span>编辑式留白</span>
              <span>信息优先于装饰</span>
            </div>
          </div>
        </section>

        <section className="ds-section" aria-labelledby="ds-colors-title">
          <div className="ds-section__head">
            <div>
              <p className="eyebrow">01 / COLOUR</p>
              <h2 id="ds-colors-title">暖纸、森林与一点陶土</h2>
            </div>
            <p>主背景与品牌色固定，深色模式保持同一语义，不重新设计一套颜色。</p>
          </div>
          <div className="ds-swatches">
            {palette.map((color) => (
              <article key={color.name} className="ds-swatch">
                <div className="ds-swatch__chip" style={{ background: `var(${color.varName})` }} />
                <div className="ds-swatch__top">
                  <strong>{color.name}</strong>
                  <span>{color.role}</span>
                </div>
                <dl>
                  <div><dt>浅色</dt><dd>{color.light}</dd></div>
                  <div><dt>深色</dt><dd>{color.dark}</dd></div>
                  <div><dt>Token</dt><dd><code>{color.varName}</code></dd></div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section className="ds-section" aria-labelledby="ds-type-title">
          <div className="ds-section__head">
            <div>
              <p className="eyebrow">02 / TYPOGRAPHY</p>
              <h2 id="ds-type-title">衬线负责情绪，无衬线负责赶路</h2>
            </div>
            <p>DM Serif Display 只用于展示性英文；Inter 用于数字与界面标签；中文正文使用 Noto Sans SC。</p>
          </div>
          <div className="ds-type-specimens">
            {typeScale.map((type) => (
              <article key={type.label} className="ds-type-row">
                <span>{type.label}</span>
                <p className={type.className}>{type.sample}</p>
              </article>
            ))}
          </div>
          <p className="ds-note">
            字体全部自托管（SIL Open Font License）。112 个 woff2 切片覆盖完整 Noto Sans SC；中文正文不会依赖 Google Fonts 的在线请求。
          </p>
        </section>

        <section className="ds-section" aria-labelledby="ds-components-title">
          <div className="ds-section__head">
            <div>
              <p className="eyebrow">03 / COMPONENTS</p>
              <h2 id="ds-components-title">克制的控件，清楚的状态</h2>
            </div>
            <p>8px 间距体系、10–16px 卡片圆角、轻边框。圆角只用于组织信息，不用来把一切变成胶囊。</p>
          </div>
          <div className="ds-component-grid">
            <article className="ds-specimen ds-specimen--wide">
              <h3>按钮与动作</h3>
              <div className="ds-button-row">
                <span className="btn btn--primary">打开规划工作台 <ArrowUpRight size={16} aria-hidden /></span>
                <span className="btn btn--secondary">地点详情</span>
                <span className="btn btn--quiet">取消</span>
                <span className="text-button"><Search size={15} aria-hidden /> 搜索 / 文本动作</span>
              </div>
              <p>主按钮默认只承载当前页面最重要的一件事。地图导航用深绿实心，次级动作使用描边或文本。</p>
            </article>

            <article className="ds-specimen">
              <h3>状态</h3>
              <div className="ds-badge-row">
                <StatusBadge tone="forest">官方来源</StatusBadge>
                <StatusBadge tone="sage">二手参考</StatusBadge>
                <StatusBadge tone="warning">待核实</StatusBadge>
                <StatusBadge tone="terra">估算</StatusBadge>
                <StatusBadge tone="muted">无需预订</StatusBadge>
              </div>
              <p>颜色永远配合文字，不让用户只靠色相辨别状态。</p>
            </article>

            <article className="ds-specimen">
              <h3>表单</h3>
              <div className="ds-input-demo">
                <label>旅行名称</label>
                <div className="ds-input-fake">2027 · 春日海岸</div>
                <span className="ds-input-helper">静态示例 · 输入框 12px 圆角，1px 边框，聚焦时 2px 森林绿描边</span>
              </div>
            </article>

            <article className="ds-specimen">
              <h3>地图钉与聚合</h3>
              <div className="ds-pin-row">
                <span className="ds-pin-wrap" dangerouslySetInnerHTML={{ __html: stopPinHtml({ id: "demo", layer: "sights", category: "landmark" }, 2, false, "#29483C") }} />
                <span className="ds-pin-wrap" dangerouslySetInnerHTML={{ __html: stopPinHtml({ id: "demo2", layer: "beaches", category: "beach" }, 2, true, "#29483C") }} />
                <span className="ds-pin-wrap" dangerouslySetInnerHTML={{ __html: poiPinHtml({ id: "demo3", layer: "food", category: "mall" }, false) }} />
                <span className="ds-pin-wrap" dangerouslySetInnerHTML={{ __html: clusterHtml(3) }} />
              </div>
              <p>今日站点用编号且不参与聚合；探索性地点用分类图标并自动聚合。选中状态由森林绿变为陶土。</p>
            </article>

            <article className="ds-specimen">
              <h3>路线语言</h3>
              <div className="ds-route-demos">
                <div><span className="ds-route-line ds-route-line--draft" /><span>草案 · 点线</span></div>
                <div><span className="ds-route-line ds-route-line--final" /><span>正式 · 实线</span></div>
              </div>
              <p>两种样式都只绘制来自路网服务的真实几何。未核实的交通不画线。</p>
            </article>

            <article className="ds-specimen ds-specimen--wide">
              <h3>间距与形状</h3>
              <div className="ds-shape-row">
                <div><span className="ds-shape ds-shape--6" /><small>6 · 状态</small></div>
                <div><span className="ds-shape ds-shape--10" /><small>10 · 输入 / 标签</small></div>
                <div><span className="ds-shape ds-shape--12" /><small>12 · 按钮 / 小卡</small></div>
                <div><span className="ds-shape ds-shape--16" /><small>16 · 照片 / 抽屉</small></div>
                <div className="ds-spacing"><span>8</span><small>基础间距 · 8px</small></div>
                <div className="ds-spacing ds-spacing--wide"><span>24</span><small>区块内边距 · 24px</small></div>
              </div>
            </article>
          </div>
        </section>

        <section className="ds-section ds-research" aria-labelledby="ds-research-title">
          <div className="ds-section__head">
            <div>
              <p className="eyebrow">04 / RESEARCH NOTES</p>
              <h2 id="ds-research-title">借鉴原则，不复制界面</h2>
            </div>
          </div>
          <div className="ds-research__grid">
            <article>
              <span>Wanderlog</span>
              <p>地图与行程并排，让用户一直在“地点—时间”之间来回看。Atlas 采用三栏工作台与共享选中状态。</p>
            </article>
            <article>
              <span>Waymark</span>
              <p>“Sunlit Cartography” 的暖纸色、单一陶土强调色和路线 thread 很有记忆点。Atlas 保留纸感与路线线，但改以森林绿为主。</p>
            </article>
            <article>
              <span>Tripsy</span>
              <p>把地点详情放在用户注意力中心，并把预订、费用、文档等上下文动作放在同一处。Atlas 把它折进地图抽屉和时间轴卡片。</p>
            </article>
          </div>
          <p className="ds-note">
            研究仅用于提炼信息组织与视觉原则，未复制任何界面资产、图片或源码。参考原文详见 docs/DESIGN_SYSTEM.md。
          </p>
        </section>

        <div className="ds-footer">
          <Link to="/" className="btn btn--primary">
            <ArrowLeft size={16} strokeWidth={1.8} aria-hidden /> 回到旅行首页
          </Link>
          <span className="eyebrow">ATLAS / EDITORIAL TRAVEL TOOLS</span>
        </div>
      </main>
    </div>
  );
}
