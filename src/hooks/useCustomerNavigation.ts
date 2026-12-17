import { useLocation, useNavigate, type NavigateOptions, type To } from "react-router-dom";
import { customerDestination, customerVersion } from "@/lib/customerNavigation";

export function useCustomerNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const version = customerVersion(location.pathname, location.search);
  const destination = (to: string, sharedMe = false) => customerDestination(to, version, sharedMe);
  const go = (to: To | number, options?: NavigateOptions) => {
    if (typeof to === "number") return navigate(to);
    const sharedMe = !!(options?.state?.openSection || options?.state?.openWallet);
    if (typeof to === "string") return navigate(destination(to, sharedMe), options);
    return navigate(to, options);
  };
  return { navigate: go, destination, version };
}