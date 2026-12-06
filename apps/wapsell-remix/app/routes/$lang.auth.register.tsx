import { redirect, type LoaderFunctionArgs } from 'react-router';

/**
 * ADR-IDN-008 — the business sign-up moved to «Vendé en Wapsell» (/vender, two steps).
 * Old links and bookmarks keep working, query included (?google=…, ?error=…).
 */
export function loader({ url }: LoaderFunctionArgs) {
  return redirect(`/vender${url.search}`, 301);
}
