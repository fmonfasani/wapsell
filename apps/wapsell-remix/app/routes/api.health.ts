import { json, type LoaderFunction } from 'react-router';

export const loader: LoaderFunction = async () => {
  return json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
};
