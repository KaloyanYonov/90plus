import { Outlet } from "react-router";
import AppNav from "./AppNav";
import ComposerProvider from "../../context/ComposerProvider";
import ViewerProvider from "../../context/ViewerProvider";

function AppLayout() {
  return (
    <ViewerProvider>
      <ComposerProvider>
        <div className="min-h-screen bg-surface text-ink">
          <AppNav />
          <main className="mx-auto max-w-2xl px-5 py-8">
            <Outlet />
          </main>
        </div>
      </ComposerProvider>
    </ViewerProvider>
  );
}

export default AppLayout;
