import styles from '../styles/index.module.css';
import axios from 'axios';
import { Notification } from 'ui';
import { GetServerSideProps } from 'next';

function Home(): JSX.Element {
  return (
    <div className={styles.container}>
      <Notification title="Zeebra" time="2m ago" text="Be a part of the moment." animationName="translate1" />
    </div>
  );
}

/**
 * Function to fetch data server side on render
 * @param {unknown} context - request context
 * @returns {props: {response: data: object}} return data
 */
export const getServerSideProps: GetServerSideProps = async (context) => {
  try {
    const res = await axios.get(`https://api.zeebra.app/waitlist`);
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
};

export default Home;
