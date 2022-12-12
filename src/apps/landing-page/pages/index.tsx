import styles from '../styles/Home.module.css';

function Home({ response: json }): JSX.Element {
  const data = json.data;
  const message = data.message;
  return <div>{message}</div>;
}

/**
 * Function to fetch data server side on render
 * @param {unknown} context - request context
 * @returns {props: {response: data: object}} return data
 */
export async function getServerSideProps(context) {
  try {
    const res = await fetch(`http://localhost:8081`, {
      method: 'GET',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
    });
    const json = await res.json();
    return {
      props: { response: json || 'No data' },
    };
  } catch (error: unknown) {
    console.log(error);
    return {
      props: { response: 'Bad' },
    };
  }
}

export default Home;
