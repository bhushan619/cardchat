import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

// Preview controls can update browser history outside React Router.
// Native pushState/replaceState do not emit the popstate event it listens for.
export default function ExternalNavigationSync() {
  const location = useLocation();
  const renderedUrl = useRef("");

  useLayoutEffect(() => {
    renderedUrl.current = `${location.pathname}${location.search}${location.hash}`;
  }, [location]);

  useEffect(() => {
    const originalPush = window.history.pushState;
    const originalReplace = window.history.replaceState;
    let pending: ReturnType<typeof setTimeout> | undefined;

    const scheduleSync = () => {
      clearTimeout(pending);
      // Let normal router navigation finish first, avoiding duplicate updates.
      pending = setTimeout(() => {
        const browserUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (browserUrl !== renderedUrl.current) {
          window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
        }
      }, 0);
    };

    const push: History["pushState"] = function (...args) {
      originalPush.apply(this, args);
      scheduleSync();
    };
    const replace: History["replaceState"] = function (...args) {
      originalReplace.apply(this, args);
      scheduleSync();
    };

    window.history.pushState = push;
    window.history.replaceState = replace;

    return () => {
      clearTimeout(pending);
      if (window.history.pushState === push) window.history.pushState = originalPush;
      if (window.history.replaceState === replace) window.history.replaceState = originalReplace;
    };
  }, []);

  return null;
}