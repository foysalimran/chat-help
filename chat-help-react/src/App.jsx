import { memo } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import "./App.css";

import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import AdminMenuScrollFix from "./components/layout/AdminMenuScrollFix";
import Layout from "./components/Layout";
import AppLayout from "./components/layout/AppLayout";
import { ROUTES } from "./routes";

function AppRoutes() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="chathelp-theme">
      <Routes>
        <Route
          element={
            <Layout>
              <AppLayout />
            </Layout>
          }
        >
          {ROUTES.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={<route.Component />}
            />
          ))}
        </Route>
      </Routes>
    </ThemeProvider>
  );
}

const MemoRoutes = memo(AppRoutes);

function App() {
  return (
    <HashRouter>
      <TooltipProvider>
        <AdminMenuScrollFix />
        <MemoRoutes />
        <Toaster />
      </TooltipProvider>
    </HashRouter>
  );
}

export default App;
