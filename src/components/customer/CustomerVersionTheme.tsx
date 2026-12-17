import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { customerVersion } from "@/lib/customerNavigation";

/** Marks the page root while a V2 customer screen is open, so dialogs and menus take the V2 look too. */
export default function CustomerVersionTheme() {
  const { pathname, search } = useLocation();
  const isV2 = customerVersion(pathname, search) === "v2";
  useEffect(() => {
    document.documentElement.classList.toggle("customer-v2", isV2);
    return () => document.documentElement.classList.remove("customer-v2");
  }, [isV2]);
  return null;
}
