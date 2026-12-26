import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Check, Download, RotateCcw, Save, TriangleAlert, Upload } from "lucide-react";
import type { Itinerary, ItineraryDay, ItineraryItem, RouteSegment } from "../types/travel";
import { Modal } from "./Modal";
import { validateItineraryDraft } from "../lib/useLocalItinerary";
import { formatDateCN, weekdayOf } from "../lib/format";
import { getDayStats } from "../lib/time";

interface ItineraryEditorDialogProps {
  open: boolean;
  onClose: () => void;
  slug: string;
  base: Itinerary;
  currentDays: ItineraryDay[];
  routes: RouteSegment[];
  travelers: number;
  isCustom: boolean;
  defaultDate?: string;
  onApply: (days: ItineraryDay[]) => void;
  onReset: () => void;
}

function cloneDays(days: ItineraryDay[]): ItineraryDay[] {
  return days.map((day) => ({ ...day, items: day.items.map((item) => ({ ...item })) }));
}

function replaceItemTime(
  days: ItineraryDay[],
  dayDate: string,
  itemId: string,
  field: "start" | "end",
  value: string,
): ItineraryDay[] {
  return days.map((day) =>
    day.date !== dayDate
      ? day
      : { ...day, items: day.items.map((item) => (item.id === itemId ? { ...item, [field]: value } : item)) },
  );
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function ItineraryEditorDialog({
  open,
  onClose,
  slug,
  base,
  currentDays,
  routes,
  travelers,
  isCustom,
  defaultDate,
  onApply,
  onReset,
}: ItineraryEditorDialogProps) {
  const [draft, setDraft] = useState<ItineraryDay[]>(() => cloneDays(currentDays));
  const [dayDate, setDayDate] = useState(defaultDate ?? currentDays[0]?.date ?? base.days[0]?.date ?? "");
  const [savedNotice, setSavedNotice] = useState(false);
  const [importNotice, setImportNotice] = useState("");
  const [importError, setImportError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(cloneDays(currentDays));
    setDayDate(
      defaultDate && currentDays.some((day) => day.date === defaultDate)
        ? defaultDate
        : currentDays[0]?.date ?? base.days[0]?.date ?? "",
    );
    setSavedNotice(false);
    setImportNotice("");
    setImportError("");
  }, [open, currentDays, defaultDate, base.days]);

  const issues = useMemo(() => validateItineraryDraft(base, routes, draft), [base, draft, routes]);
  const currentDay = draft.find((day) => day.date === dayDate) ?? draft[0];
  const baseDay = base.days.find((day) => day.date === currentDay?.date) ?? base.days[0];
  const hasChanges = JSON.stringify(draft) !== JSON.stringify(currentDays);

  const updateTime = (item: ItineraryItem, field: "start" | "end", value: string) => {
    if (!currentDay) return;
    setDraft((previous) => replaceItemTime(previous, currentDay.date, item.id, field, value));
    setSavedNotice(false);
  };

  const handleSave = () => {
    if (issues.length > 0) return;
    onApply(draft);
    setSavedNotice(true);
    window.setTimeout(() => onClose(), 350);
  };

  const handleReset = () => {
    onReset();
    setDraft(cloneDays(base.days));
    setSavedNotice(false);
  };

  const handleDownload = () => {
    downloadJson(`atlas-${slug}-itinerary-local.json`, {
      ...base,
      name: `${base.name} · 本机时间调整`,
      exportedAt: new Date().toISOString(),
      days: draft,
    });
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { days?: unknown };
      const days = Array.isArray(parsed) ? parsed : parsed?.days;
      if (!Array.isArray(days)) {
        setImportError("没有在文件里找到 days 数组；请选择本编辑器下载的行程 JSON。");
        setImportNotice("");
        return;
      }
      const importIssues = validateItineraryDraft(base, routes, days as ItineraryDay[]);
      if (importIssues.length > 0) {
        setImportError(`导入未采用：${importIssues[0]}`);
        setImportNotice("");
        return;
      }
      setDraft(cloneDays(days as ItineraryDay[]));
      setImportError("");
      setImportNotice("已读入导入的时间表。请检查后点击「保存本机调整」，才会写入这台设备的本地覆盖层。");
      setSavedNotice(false);
    } catch {
      setImportError("无法读取这个文件：它不是有效的 JSON。");
      setImportNotice("");
    }
  };

  const stats = currentDay ? getDayStats(currentDay, routes, travelers) : null;
  const changedCount = draft.reduce(
    (count, day) =>
      count +
      day.items.filter((item) => {
        const baseItem = base.days.find((entry) => entry.date === day.date)?.items.find((entry) => entry.id === item.id);
        return baseItem && (baseItem.start !== item.start || baseItem.end !== item.end);
      }).length,
    0,
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="LOCAL TIME EDIT / DOES NOT TOUCH THE REPO"
      title="本机调整行程时间"
      size="lg"
    >
      <div className="itinerary-editor">
        <div className="itinerary-editor__intro">
          <p>
            只改时间，不改地点、顺序或路线。这是本机覆盖层（localStorage）：不会写回 GitHub JSON，也不会替你们确认日期、酒店或预订。
            必须满足每一段的真实路线缓冲，才能保存。
          </p>
          {isCustom && <p className="itinerary-editor__custom">当前显示的是本机调整版，不是仓库草案。</p>}
        </div>

        <div className="itinerary-editor__days" role="tablist" aria-label="选择要调整的日期">
          {draft.map((day) => (
            <button
              key={day.date}
              type="button"
              role="tab"
              aria-selected={day.date === currentDay?.date}
              className={`itinerary-editor__day${day.date === currentDay?.date ? " is-active" : ""}`}
              onClick={() => setDayDate(day.date)}
            >
              <span>{day.label}</span>
              <strong>{formatDateCN(day.date)} · {weekdayOf(day.date)}</strong>
            </button>
          ))}
        </div>

        {currentDay && baseDay && (
          <>
            <div className="itinerary-editor__dayhead">
              <div>
                <span className="eyebrow">{currentDay.label}</span>
                <h3>{currentDay.theme}</h3>
              </div>
              {stats && (
                <div className="itinerary-editor__stats">
                  <span>交通 {stats.transportMinutes} 分钟</span>
                  <span>停留 {stats.stayMinutes} 分钟</span>
                  <span>缓冲 {stats.slackMinutes} 分钟</span>
                </div>
              )}
            </div>

            <div className="itinerary-editor__items">
              {currentDay.items.map((item, index) => {
                const original = baseDay.items.find((entry) => entry.id === item.id);
                const changed = original && (original.start !== item.start || original.end !== item.end);
                const route = item.incomingRouteId ? routes.find((entry) => entry.id === item.incomingRouteId) : null;
                return (
                  <div className={`itinerary-editor__item${changed ? " is-changed" : ""}`} key={item.id}>
                    <div className="itinerary-editor__item-title">
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <div>
                        <strong>{item.title}</strong>
                        <small>
                          {route ? (index === 0 ? "第一站" : `${route.modeLabel} ${route.durationMinutes} 分钟 · 来自上一站`) : "路线待核实"}
                        </small>
                      </div>
                    </div>
                    <div className="itinerary-editor__times">
                      <label>
                        <span>开始</span>
                        <input
                          type="time"
                          value={item.start}
                          aria-label={`${item.title} 开始时间`}
                          onChange={(event) => updateTime(item, "start", event.target.value)}
                        />
                      </label>
                      <span className="itinerary-editor__dash" aria-hidden>→</span>
                      <label>
                        <span>结束</span>
                        <input
                          type="time"
                          value={item.end}
                          aria-label={`${item.title} 结束时间`}
                          onChange={(event) => updateTime(item, "end", event.target.value)}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {issues.length > 0 && (
          <div className="itinerary-editor__issues" role="alert">
            <TriangleAlert size={16} strokeWidth={1.8} aria-hidden />
            <div>
              <strong>还差一点，不能保存：</strong>
              <ul>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
            </div>
          </div>
        )}
        {savedNotice && (
          <p className="itinerary-editor__saved" role="status">
            <Check size={15} strokeWidth={2} aria-hidden /> 已保存到这台设备。工作台与执行页会使用这份本机时间表。
          </p>
        )}
        {importNotice && (
          <p className="itinerary-editor__saved" role="status">
            <Check size={15} strokeWidth={2} aria-hidden /> {importNotice}
          </p>
        )}
        {importError && (
          <div className="itinerary-editor__issues" role="alert">
            <TriangleAlert size={16} strokeWidth={1.8} aria-hidden />
            <div><strong>{importError}</strong></div>
          </div>
        )}
        {issues.length === 0 && changedCount > 0 && !savedNotice && (
          <p className="itinerary-editor__hint">已改动 {changedCount} 个时间点；保存前可继续调整。</p>
        )}
        {issues.length === 0 && changedCount === 0 && (
          <p className="itinerary-editor__hint">还没有修改时间。当前时间表与已保存的版本一致。</p>
        )}

        <div className="itinerary-editor__actions">
          <div className="itinerary-editor__actions-left">
            <button type="button" className="btn btn--quiet btn--small" onClick={handleDownload}>
              <Download size={14} strokeWidth={1.7} aria-hidden /> 下载当前行程 JSON
            </button>
            <button type="button" className="btn btn--quiet btn--small" onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} strokeWidth={1.7} aria-hidden /> 导入行程 JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="导入行程 JSON 文件"
              tabIndex={-1}
              onChange={handleImport}
            />
            {isCustom && (
              <button type="button" className="btn btn--quiet btn--small" onClick={handleReset}>
                <RotateCcw size={14} strokeWidth={1.7} aria-hidden /> 恢复仓库草案
              </button>
            )}
          </div>
          <div className="itinerary-editor__actions-right">
            <button type="button" className="btn btn--secondary btn--small" onClick={onClose}>取消</button>
            <button type="button" className="btn btn--primary btn--small" onClick={handleSave} disabled={issues.length > 0 || !hasChanges}>
              <Save size={14} strokeWidth={1.7} aria-hidden /> 保存本机调整
            </button>
          </div>
        </div>
        <p className="itinerary-editor__footnote">
          下载的 JSON 是你当前（含本机改动）的行程快照，可用于交给 AI 生成一次明确的仓库更新。下载本身不会提交或部署。
          本轮编辑入口只修改时间；调整顺序、增删节点与正式方案切换仍需要数据层更新。
        </p>
      </div>
    </Modal>
  );
}
