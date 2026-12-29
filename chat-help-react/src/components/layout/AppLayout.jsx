import { memo } from "react";
import { Outlet } from "react-router-dom";

import { HeaderActionsProvider } from "@/components/header-actions";
import AppHeader from "./AppHeader";

function AppLayoutContent() {
  return (
    <HeaderActionsProvider>
      <div className="flex min-w-0 flex-1 flex-col bg-muted dark:bg-background">
        <AppHeader />
        {/* `overflow-x-clip`, not `-hidden`: hidden on one axis computes the
            other to `auto`, which makes this a scroll container — the page then
            stops scrolling, this element scrolls instead, and every sticky
            descendant measures its offset from THIS box rather than the
            viewport (the settings rail and toolbar pinned ~96px too low, with
            the fields clipped under them). `clip` cuts the same horizontal
            overflow without creating a scroll container. */}
        <main className="flex-1 overflow-x-clip">
          <Outlet />
        </main>
      </div>
    </HeaderActionsProvider>
  );
}

export default memo(AppLayoutContent);
