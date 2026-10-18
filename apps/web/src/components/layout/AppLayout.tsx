import { Outlet } from "react-router";
import AppNav from "./AppNav";

function AppLayout() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <AppNav />
      <main className="mx-auto max-w-2xl px-5 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;
