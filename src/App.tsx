import { useEffect } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { ThemeProvider, TripStoreProvider } from "./lib/store";
import { HomePage } from "./pages/HomePage";
import { WorkbenchPage } from "./pages/WorkbenchPage";
import { ExecutionPage } from "./pages/ExecutionPage";
import { DesignSystemPage } from "./pages/DesignSystemPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { HotelsPage } from "./pages/HotelsPage";
import { BudgetPage } from "./pages/BudgetPage";
import { AlternativesPage } from "./pages/AlternativesPage";
import { ChecklistPage } from "./pages/ChecklistPage";

import { CrossBorderPage } from "./pages/CrossBorderPage";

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
            <Route path="/trips/:slug/cross-border" element={<CrossBorderPage />} />
            <Route path="/trips/:slug/hotels" element={<HotelsPage />} />
            <Route path="/trips/:slug/budget" element={<BudgetPage />} />
            <Route path="/trips/:slug/alternatives" element={<AlternativesPage />} />
            <Route path="/trips/:slug/checklist" element={<ChecklistPage />} />
            <Route path="/design" element={<DesignSystemPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </HashRouter>
      </TripStoreProvider>
    </ThemeProvider>
  );
}
