import { useEffect, useId, useState, type FormEvent } from "react";
import type { TripDraftInput, TripStatus, TripSummary } from "../types/travel";
import { Modal } from "./Modal";

const EDITABLE_STATUSES: { value: TripStatus; label: string }[] = [
  { value: "idea", label: "构思中" },
  { value: "planning", label: "规划中" },
  { value: "ready", label: "待出发" },
  { value: "traveling", label: "旅行中" },
  { value: "completed", label: "已结束" },
];

interface TripFormDialogProps {
  open: boolean;
  mode: "create" | "edit";
  trip?: TripSummary | null;
  onClose: () => void;
  onSubmit: (input: TripDraftInput) => void;
}

export function TripFormDialog({ open, mode, trip, onClose, onSubmit }: TripFormDialogProps) {
  const formId = useId();
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<TripStatus>("planning");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(trip?.title ?? "");
    setDestination(trip && trip.destination !== "目的地待定" ? trip.destination : "");
    setStartDate(trip?.startDate ?? "");
    setEndDate(trip?.endDate ?? "");
    setStatus(trip?.status === "archived" ? "planning" : (trip?.status ?? "planning"));
    setSummary(trip?.summary ?? "");
    setError("");
  }, [open, trip]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("请先给这趟旅行起一个名字。");
      return;
    }
    if (!startDate || !endDate) {
      setError("请填写出发日期与结束日期。");
      return;
    }
    if (endDate < startDate) {
      setError("结束日期不能早于出发日期。");
      return;
    }
    setError("");
    onSubmit({ title, destination, startDate, endDate, status, summary });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={mode === "create" ? "NEW JOURNEY" : "EDIT JOURNEY"}
      title={mode === "create" ? "新建一趟旅行" : "编辑旅行项目"}
      size="sm"
    >
      <form id={formId} className="trip-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor={`${formId}-title`}>旅行名称</label>
          <input
            id={`${formId}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="例如：2027 · 春日海岸"
            autoComplete="off"
            maxLength={40}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${formId}-destination`}>目的地</label>
          <input
            id={`${formId}-destination`}
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="还在考虑也可以先留空"
            autoComplete="off"
            maxLength={40}
          />
        </div>
        <div className="form-grid form-grid--two">
          <div className="form-field">
            <label htmlFor={`${formId}-start`}>出发日期</label>
            <input
              id={`${formId}-start`}
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-end`}>结束日期</label>
            <input
              id={`${formId}-end`}
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor={`${formId}-status`}>旅行状态</label>
          <select id={`${formId}-status`} value={status} onChange={(event) => setStatus(event.target.value as TripStatus)}>
            {EDITABLE_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor={`${formId}-summary`}>一句话摘要</label>
          <textarea
            id={`${formId}-summary`}
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            placeholder="这趟旅行最想得到什么？"
            rows={3}
            maxLength={160}
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <p className="form-hint">
          本地编辑只保存在这台设备的浏览器里，不会自动改写仓库中的 JSON，也不会同步到其他设备。结构化行程数据由
          AI 在确认后维护。
        </p>
        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="btn btn--primary">
            {mode === "create" ? "保存这趟旅行" : "保存修改"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
