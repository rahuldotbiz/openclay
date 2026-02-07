import { Routes, Route } from "react-router-dom";
import { AppShell } from "./AppShell";
import { DashboardPage } from "@/pages/DashboardPage";
import { TablePage } from "@/pages/TablePage";

export function AppLayout() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/tables/:tableId" element={<TablePage />} />
      </Routes>
    </AppShell>
  );
}
