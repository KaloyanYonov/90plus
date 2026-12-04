import { Outlet } from "react-router";
import AppNav from "./AppNav";
import ComposerProvider from "../../context/ComposerProvider";
import NotificationsProvider from "../../context/NotificationsProvider";
import ViewerProvider from "../../context/ViewerProvider";

function AppLayout() {
  return (
    <ViewerProvider>
      <NotificationsProvider>
        <ComposerProvider>
          <div className="min-h-screen text-ink">
            <div className="mx-auto max-w-[90rem] lg:flex">
              <AppNav />
              <main className="min-w-0 flex-1 px-4 pt-6 pb-28 sm:px-6 sm:pb-10 lg:px-8 lg:pt-8">
                <Outlet />
              </main>
            </div>
          </div>
        </ComposerProvider>
      </NotificationsProvider>
    </ViewerProvider>
  );
}

export default AppLayout;
