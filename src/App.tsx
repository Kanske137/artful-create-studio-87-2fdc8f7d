import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "./pages/NotFound.tsx";
import EditorPage from "./pages/EditorPage.tsx";
import { RequireAdmin } from "./components/admin/RequireAdmin.tsx";

import { useCartSync } from "./hooks/useCartSync";
import { useShopContextBootstrap } from "./hooks/useShopContextBootstrap";

// Admin och startsidan laddas för sig: kunderna i editorn behöver dem aldrig.
const Index = lazy(() => import("./pages/Index.tsx"));
const AdminConfigs = lazy(() => import("./pages/AdminConfigs.tsx"));
const DesignerPage = lazy(() => import("./pages/admin/DesignerPage.tsx"));
const AnalyticsPage = lazy(() => import("./pages/admin/AnalyticsPage.tsx"));
const ChatPage = lazy(() => import("./pages/admin/ChatPage.tsx"));
const DropoffPage = lazy(() => import("./pages/admin/DropoffPage.tsx"));
const PortraitTestPage = lazy(() => import("./pages/admin/PortraitTestPage.tsx"));
const VehicleTestPage = lazy(() => import("./pages/admin/VehicleTestPage.tsx"));

const queryClient = new QueryClient();

const AppRoutes = () => {
  useCartSync();
  useShopContextBootstrap();
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <Routes>
        {/* Kundvända sidor — aldrig grindade. */}
        <Route path="/home" element={<Index />} />
        <Route path="/editor" element={<EditorPage />} />
        {/* Adminsidor — kräver inloggad admin (RequireAdmin). */}
        <Route path="/" element={<RequireAdmin><AdminConfigs /></RequireAdmin>} />
        <Route path="/admin/configs" element={<RequireAdmin><AdminConfigs /></RequireAdmin>} />
        <Route path="/admin/designer/:handle" element={<RequireAdmin><DesignerPage /></RequireAdmin>} />
        <Route path="/admin/analytics" element={<RequireAdmin><AnalyticsPage /></RequireAdmin>} />
        <Route path="/admin/kundchatt" element={<RequireAdmin><ChatPage /></RequireAdmin>} />
        <Route path="/admin/avhopp" element={<RequireAdmin><DropoffPage /></RequireAdmin>} />
        <Route path="/admin/portratt-test" element={<RequireAdmin><PortraitTestPage /></RequireAdmin>} />
        <Route path="/admin/fordonstest" element={<RequireAdmin><VehicleTestPage /></RequireAdmin>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
