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

import { PlannerLayout } from "./components/PlannerLayout";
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
            <Route path="/trips/:slug" element={<PlannerLayout />}>
              <Route index element={<WorkbenchPage />} />
              <Route path="cross-border" element={<CrossBorderPage />} />
              <Route path="hotels" element={<HotelsPage />} />
              <Route path="budget" element={<BudgetPage />} />
              <Route path="alternatives" element={<AlternativesPage />} />
              <Route path="checklist" element={<ChecklistPage />} />
            </Route>
            <Route path="/trips/:slug/execution" element={<ExecutionPage />} />
            <Route path="/design" element={<DesignSystemPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </HashRouter>
      </TripStoreProvider>
    </ThemeProvider>
  );
}
