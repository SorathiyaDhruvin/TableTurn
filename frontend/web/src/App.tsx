import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import DashboardLayout from "./components/layout/DashboardLayout";
import MenuManagement from "./pages/MenuManagement";
import MenuImport from "./pages/MenuImport";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Navigate to="/menu" replace />} />
          <Route path="/menu" element={<MenuManagement />} />
          <Route path="/menu-import" element={<MenuImport />} />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/menu" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
