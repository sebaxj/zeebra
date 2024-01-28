import { LoaderFunctionArgs } from '@remix-run/node';
import { Form, useLoaderData } from '@remix-run/react';
import Button from '~/components/Button';
import styles from '~/styles/index.module.css';
import { getToken } from '~/utils/session.server';

export async function loader({ request }: LoaderFunctionArgs): Promise<string | null> {
  const token: string | undefined = await getToken(request);
  return token ?? null;
}

export default function Home(): JSX.Element {
  const token = useLoaderData<typeof loader>();

  return (
    <div className={styles.container}>
      <h1 className={styles.header}>Zeebra</h1>
      {token ? (
        <Form action="/logout" method="post">
          <Button type="submit">Logout</Button>
        </Form>
      ) : (
        <Form action="/login" method="get">
          <Button type="submit">Login</Button>
        </Form>
      )}
    </div>
  );
}
