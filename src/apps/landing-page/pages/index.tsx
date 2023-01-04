import styles from '../styles/index.module.css';
import axios from 'axios';
import { Notification } from 'ui';
import { GetServerSideProps } from 'next';

function Home(): JSX.Element {
  return (
    <div className={styles.container}>
      <div style={{ zIndex: 3 }}>
        <Notification
          title="Zeebra"
          time="2m ago"
          text="Be a part of the moment."
          animationName="translate1"
          notificationWidth="380px"
        />
      </div>
      <div style={{ zIndex: 2, marginTop: -54 }}>
        <Notification
          title="Check it Out"
          time="1m ago"
          text="Maya and 6 others are now at Opal."
          animationName="translate2"
          notificationWidth="350px"
        />
      </div>
      <div style={{ zIndex: 1, marginTop: -54 }}>
        <Notification
          title="Join the Festivities"
          time="30s ago"
          text="Caroline told you to come to Patio."
          animationName="translate3"
          notificationWidth="330px"
        />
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
