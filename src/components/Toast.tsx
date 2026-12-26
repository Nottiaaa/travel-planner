import { CheckCircle2, Info, X } from "lucide-react";
import { cx } from "../lib/cx";

export interface ToastMessage {
  id: number;
  text: string;
  tone?: "neutral" | "success";
}

export function ToastStack({
  messages,
  onDismiss,
}: {
  messages: ToastMessage[];
  onDismiss: (id: number) => void;
}) {
  if (messages.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {messages.map((message) => (
        <div key={message.id} className={cx("toast", message.tone === "success" && "toast--success")} role="status">
          {message.tone === "success" ? (
            <CheckCircle2 size={17} aria-hidden />
          ) : (
            <Info size={17} aria-hidden />
          )}
          <span>{message.text}</span>
          <button type="button" className="toast__close" aria-label="关闭提示" onClick={() => onDismiss(message.id)}>
            <X size={14} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
