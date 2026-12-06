import { redirect, type LoaderFunctionArgs } from 'react-router';

/** ADR-IDN-010 — the panel moved from /:lang/dashboard to /panel. Old links keep working. */
export function loader({ url }: LoaderFunctionArgs) {
  return redirect(`/panel${url.search}`, 301);
}
