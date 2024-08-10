import {
  Links,
  LiveReload,
  Meta,
  Outlet,
  Scripts,
  useLoaderData,
  useRouteError,
} from '@remix-run/react';
import { cssBundleHref } from '@remix-run/css-bundle';
import { json, TypedResponse } from '@remix-run/node';
import type { LinksFunction } from '@remix-run/node';
import '~/styles/root.css';
import tailwind from '~/styles/tailwind.css';
import { getErrorMessage } from './utils/util';

const links: LinksFunction = () => [
  { rel: 'stylesheet', href: tailwind },
  ...(cssBundleHref ? [{ rel: 'stylesheet', href: cssBundleHref }] : []),
];

async function loader(): Promise<
  TypedResponse<{
    ENV: {
      API_URL: string | undefined;
    };
  }>
> {
  return json({
    ENV: {
      API_URL: process.env.API_URL,
    },
  });
}

export default function App(): JSX.Element {
  const data = useLoaderData<typeof loader>();

  return (
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/zeebra.webp" />
        <link
          href="https://api.tiles.mapbox.com/mapbox-gl-js/v1.13.3/mapbox-gl.css"
          rel="stylesheet"
        />
        <title>Zeebra</title>
        <Meta />
        <Links />
      </head>
      <body>
        <LiveReload />
        <Outlet />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.ENV = ${JSON.stringify(data.ENV)}`,
          }}
        />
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
        <link rel="icon" href="/zeebra.webp" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Zeebra</title>
        <Meta />
        <Links />
      </head>
      <body>
        <h1>Oh no!</h1>
        {getErrorMessage(error)}
        <Scripts />
      </body>
    </html>
  );
}

export { ErrorBoundry, links, loader };
