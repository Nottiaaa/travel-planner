import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Brand } from "../components/Brand";

export function NotFoundPage() {
  return (
    <div className="empty-trip-page">
      <header className="empty-trip-page__header">
        <Brand />
      </header>
      <main className="empty-trip-page__body">
        <p className="eyebrow">404 / OFF THE MAP</p>
        <h1>这条路线还不在图上。</h1>
        <p>页面不存在，或者链接已经改变。回到旅行首页，重新找到这趟旅程。</p>
        <Link to="/" className="btn btn--primary">
          <ArrowLeft size={16} strokeWidth={1.8} aria-hidden /> 回到旅行首页
        </Link>
      </main>
    </div>
  );
}
