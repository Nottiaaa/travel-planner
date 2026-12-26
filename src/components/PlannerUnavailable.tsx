import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Brand } from "./Brand";

export function PlannerUnavailable({ title, message }: { title: string; message: string }) {
  return (
    <div className="empty-trip-page">
      <header className="empty-trip-page__header">
        <Brand />
        <Link to="/" className="btn btn--secondary btn--small">
          <ArrowLeft size={15} strokeWidth={1.7} aria-hidden /> 旅行首页
        </Link>
      </header>
      <main className="empty-trip-page__body">
        <p className="eyebrow">PLANNER MODULE</p>
        <h1>{title}</h1>
        <p>{message}</p>
        <Link to="/" className="btn btn--primary">
          返回旅行首页
        </Link>
      </main>
    </div>
  );
}
