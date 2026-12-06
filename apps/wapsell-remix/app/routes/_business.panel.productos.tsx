import { redirect, type LoaderFunctionArgs } from 'react-router';

/**
 * The section is called Mercadería since OR-B4-046 (the Catálogo is what the store shows).
 * Old links, bookmarks and the manual keep working, with their filters.
 */
export function loader({ url }: LoaderFunctionArgs) {
  return redirect(`/panel/mercaderia${url.search}`, 301);
}
