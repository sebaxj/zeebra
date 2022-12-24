import styles from '../styles/index.module.css';
import axios from 'axios';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Image from 'next/image';
import { Popup } from 'ui';
import { useState } from 'react';
import { GetServerSideProps } from 'next';

function Home({ response: json }): JSX.Element {
  // trigger controls the sign-up popup
  const [trigger, setTrigger] = useState(false);

  // num users who have signed up on the waitlist
  const numUsers: number = json.data;

  return (
    <div className={styles.container}>
      <div className={styles.flex}>
        <div className={styles.transform}>
          <Image src="/zeebra.png" alt="Zeebra Logo" width={300} height={300} className={styles.image} />
        </div>
        <Header setTrigger={setTrigger} />
        <Footer numUsers={numUsers} />
        <Popup trigger={trigger} setTrigger={setTrigger}>
          <h3 style={{ color: 'black' }}>Sign up for the waitlist!</h3>
        </Popup>
      </div>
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
