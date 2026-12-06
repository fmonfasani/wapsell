import { Outlet, useParams } from 'react-router';
import type { LoaderFunction } from 'react-router';

export const loader: LoaderFunction = async ({ params }) => {
  const validLocales = ['es', 'en'];
  const locale = validLocales.includes(params.lang as string)
    ? params.lang
    : 'es';

  return { locale };
};

export default function LocaleLayout() {
  const { lang } = useParams();

  return (
    <div data-locale={lang}>
      <Outlet />
    </div>
  );
}
