import { Routes, Route } from "react-router-dom";

// Placeholder components - will be built in Phase 3
function DashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">Welcome to ClayFlow!</p>
      </div>
    </div>
  );
}

export function AppLayout() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/tables/:tableId" element={<DashboardPage />} />
    </Routes>
  );
}
