import { Links, LiveReload, Meta, Outlet, Scripts, useRouteError } from '@remix-run/react';
import { cssBundleHref } from '@remix-run/css-bundle';
import type { LinksFunction } from '@remix-run/node';
import '~/styles/root.css';
import tailwind from '~/styles/tailwind.css';
import { getErrorMessage } from './utils/util';

const links: LinksFunction = () => [
  { rel: 'stylesheet', href: tailwind },
  ...(cssBundleHref ? [{ rel: 'stylesheet', href: cssBundleHref }] : []),
];

export default function App(): JSX.Element {
  return (
    <html>
      <head>
        <title>Zeebra</title>
        <link rel="icon" href="data:image/x-icon;base64,AA" />
        <link
          href="https://api.tiles.mapbox.com/mapbox-gl-js/v1.13.3/mapbox-gl.css"
          rel="stylesheet"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <Meta />
        <Links />
      </head>
      <body>
        <LiveReload />
        <Outlet />
        <Scripts />
      </body>
    </html>
  );
}

/**
 * Error Boundry
 * This component will catch any error that is thrown in the child components
 * and display a fallback UI.
 */
function ErrorBoundry(): JSX.Element {
  const error: unknown = useRouteError();
  return (
    <html>
      <head>
        <title>Oh no!</title>
        <link rel="icon" href="data:image/x-icon;base64,AA" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <Meta />
        <Links />
      </head>
      <body>
        {getErrorMessage(error)}
        <Scripts />
      </body>
    </html>
  );
}

export { ErrorBoundry, links };
