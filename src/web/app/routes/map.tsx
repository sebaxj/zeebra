import { Outlet } from '@remix-run/react';

export default function Map(): JSX.Element {
  return (
    <>
      <h1>Map</h1>
      <Outlet />
    </>
  );
}
