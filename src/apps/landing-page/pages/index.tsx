import styles from '../styles/index.module.css';
import { Button, Notification, Popup } from 'ui';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import axios from 'axios';

function Home(): JSX.Element {
  // trigger controls the sign-up popup
  const [trigger, setTrigger] = useState(false);
  // get csrf token from api
  const [csrfToken, setCsrfToken] = useState('');

  useEffect(() => {
    // send request to api to get csrf token
    axios
      .get(`https://api.zeebra.app/csrf-token`)
      .then((response) => {
        if (response.status !== 200) throw new Error(response.statusText);
        // set csrf token
        setCsrfToken(response.data.data);
      })
      .catch((err: unknown) => {
        console.log(err);
      });
  }, []);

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
      <Image src="/iphone.png" alt="iPhone prototype" width={292} height={600} className={styles.iphone} />
      <Popup trigger={trigger} setTrigger={setTrigger}>
        <form method="post" action="https://api.zeebra.app/waitlist">
          <input type="hidden" name="_csrf" value={csrfToken} />
          <input type="text" name="email" placeholder="E-Mail" required />
          <input type="text" name="firstName" placeholder="First Name" required />
          <input type="text" name="lastName" placeholder="Last Name" required />
          <select name="howDidYouHear" required>
            <option value="" disabled selected>
              How did you hear about Zeebra?
            </option>
            <option value="reddit">Reddit</option>
            <option value="instagram">Instagram</option>
            <option value="word-of-mouth">Word of mouth</option>
          </select>
          <Button buttonType="submit">Sign Up</Button>
        </form>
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
    const res = await axios.get(`http://localhost:8081/csrf-token`);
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
