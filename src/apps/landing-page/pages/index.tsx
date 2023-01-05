import styles from '../styles/index.module.css';
import { Notification, Button, Popup } from 'ui';
import Image from 'next/image';
import { useState } from 'react';

function Home(): JSX.Element {
  // trigger controls the sign-up popup
  const [trigger, setTrigger] = useState(false);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <p className={styles.zeebra}>Zeebra</p>
        <p className={styles.motto}>be a part of the moment</p>
        <Button onClick={() => setTrigger(true)}>Join the Waitlist</Button>
      </div>
      <div style={{ zIndex: 4 }}>
        <Notification
          title="Zeebra"
          time="2m ago"
          text="Be a part of the moment"
          animationName="translate1-notification"
          notificationWidth="380px"
          iconSize="40px"
        />
      </div>
      <div style={{ zIndex: 3, marginTop: -54 }}>
        <Notification
          title="Check it Out"
          time="1m ago"
          text="Maya and 6 others are now at Opal"
          animationName="translate2-notification"
          notificationWidth="346px"
          iconSize="40px"
        />
      </div>
      <div style={{ zIndex: 2, marginTop: -54 }}>
        <Notification
          title="Join the Festivities"
          time="30s ago"
          text="Caroline told you to come to Patio"
          animationName="translate3-notification"
          notificationWidth="312px"
          iconSize="1px"
          iconAnimation="expand-icon-notification"
        />
      </div>
      <Image src="/iphone.png" alt="iPhone prototype" width={292} height={600} className={styles.phone} />
      <Popup trigger={trigger} setTrigger={setTrigger}>
        <h3 style={{ color: 'black' }}>Sign up for the waitlist!</h3>
        test
      </Popup>
    </div>
  );
}

/**
 * Function to fetch data server side on render
 * @param {unknown} context - request context
 * @returns {props: {response: data: object}} return data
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
 */

export default Home;
