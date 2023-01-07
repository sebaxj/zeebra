import styles from '../styles/index.module.css';
import { Button, Notification, Popup } from 'ui';
import Image from 'next/image';
import { useState } from 'react';

/*
 * Helper function to fetch data and return the json response
 */
const fetcher = (url: string) => fetch(url, { credentials: 'include' }).then((res) => res.json());

/*
 * Interfacec for waitlist sign-up
 */
interface WaitlistSignup {
  email: string;
  firstName: string;
  lastName: string;
  howDidYouHear: string;
  _csrf: string;
}

function Home(): JSX.Element {
  // trigger controls the sign-up popup
  const [trigger, setTrigger] = useState(false);

  // callback function on form submit
  const handleSubmit = async (event) => {
    // Stop the form from submitting and refreshing the page.
    event.preventDefault();

    // get csrf token from api
    const responseJson = await fetcher('https://api.zeebra.app/csrf-token');

    // Get data from the form.
    const data: WaitlistSignup = {
      email: event.target.email.value,
      firstName: event.target.firstName.value,
      lastName: event.target.lastName.value,
      howDidYouHear: event.target.howDidYouHear.value,
      _csrf: responseJson.data,
    };

    // Send the data to the server in JSON format.
    const JSONdata = JSON.stringify(data);

    // Send the request
    fetch('https://api.zeebra.app/waitlist', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSONdata,
    })
      .then((res: Response) => {
        if (res.status === 200) {
          // Success!
          alert('Success!');
          setTrigger(false);
        } else {
          // Error!
          console.error(res.statusText);
          alert('Error: ' + res.statusText);
        }
      })
      .catch((err: unknown) => {
        console.error(err);
        alert('Error: ' + err);
      });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <p className={styles.zeebra}>ZEEBRA</p>
        <p className={styles.motto}>be part of the moment</p>
        <Button onClick={() => setTrigger(true)}>JOIN THE WAITLIST</Button>
      </div>
      <div style={{ zIndex: 4 }}>
        <Notification
          title="Zeebra"
          time="2m ago"
          text="Be part of the moment"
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
      <div className={styles.iphone}>
        <Image src="/iphone.webp" alt="iPhone prototype" width={292} height={600} />
      </div>
      <Popup trigger={trigger} setTrigger={setTrigger}>
        <form onSubmit={handleSubmit}>
          <input type="text" name="email" placeholder="E-Mail" required />
          <input type="text" name="firstName" placeholder="First Name" autoCapitalize="words" required />
          <input type="text" name="lastName" placeholder="Last Name" autoCapitalize="words" required />
          <select name="howDidYouHear" required defaultValue="">
            <option value="" disabled>
              How did you hear about Zeebra?
            </option>
            <option value="reddit">Reddit</option>
            <option value="instagram">Instagram</option>
            <option value="word-of-mouth">Word of mouth</option>
          </select>
          <div className={styles.footer}>
            <Button className="button-fixed-width" onClick={() => setTrigger(false)}>
              CANCEL
            </Button>
            <Button className="button-fixed-width" buttonType="submit">
              JOIN!
            </Button>
          </div>
        </form>
      </Popup>
    </div>
  );
}

export default Home;
