import styles from '../styles/index.module.css';
import axios from 'axios';
import Header from '../components/Header';
import { Button } from 'ui';

function printHello() {
  console.log('hello');
}

function Home({ response: json }): JSX.Element {
  const numUsers: number = json.data;
  return (
    <div className={styles.center}>
      <div className={styles.transform}>
        <img src="/zeebra.png" alt="Zeebra Logo" className={styles.image} />
      </div>
      <Header numUsers={numUsers} />
      <Button onClick={printHello}>Sign up</Button>
    </div>
  );
}

/**
 * Function to fetch data server side on render
 * @param {unknown} context - request context
 * @returns {props: {response: data: object}} return data
 */
export async function getServerSideProps(context) {
  try {
    const res = await axios.get(`http://localhost:8081/waitlist`);
    const json = res.data;
    if (res.status !== 200) throw new Error(res.statusText);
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
