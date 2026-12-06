import { type LoaderFunction } from '@remix-run/node';

export const loader: LoaderFunction = async () => {
  return Response.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
};
