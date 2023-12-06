import { Links, Meta, Outlet, Scripts } from '@remix-run/react';
import { cssBundleHref } from '@remix-run/css-bundle';
import type { LinksFunction } from '@remix-run/node';
import '~/styles/root.css';
import '../fonts/SpaceGrotesk-Light.ttf';
import '../fonts/SpaceGrotesk-Medium.ttf';
import '../fonts/SpaceGrotesk-Regular.ttf';
import '../fonts/SpaceGrotesk-SemiBold.ttf';
import '../fonts/SpaceGrotesk-Bold.ttf';
import '../fonts/Righteous-Regular.ttf';

export const links: LinksFunction = () => [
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
        <Outlet />
        <Scripts />
      </body>
    </html>
  );
}
