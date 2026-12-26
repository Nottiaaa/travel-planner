import { useEffect } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { ThemeProvider, TripStoreProvider } from "./lib/store";
import { HomePage } from "./pages/HomePage";
import { WorkbenchPage } from "./pages/WorkbenchPage";
import { ExecutionPage } from "./pages/ExecutionPage";
import { DesignSystemPage } from "./pages/DesignSystemPage";
import { NotFoundPage } from "./pages/NotFoundPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <TripStoreProvider>
        <HashRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/trips/:slug" element={<WorkbenchPage />} />
            <Route path="/trips/:slug/execution" element={<ExecutionPage />} />
            <Route path="/design" element={<DesignSystemPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </HashRouter>
      </TripStoreProvider>
    </ThemeProvider>
  );
}
