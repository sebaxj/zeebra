import styles from '../styles/Header.module.css';
import { Popup } from 'ui';
import { useState } from 'react';

type HeaderProps = {
  numUsers: number;
};

export default function Header(props: HeaderProps): JSX.Element {
  // trigger controls the sign-up popup
  const [trigger, setTrigger] = useState(false);

  return (
    <div className={styles.container}>
      <section className={styles.header}>Zeebra</section>
      <button className={styles.button} onClick={() => setTrigger(true)}>
        Sign up
      </button>
      <section className={styles.numUsers}>{props.numUsers} users have signed up for the waitlist so far!</section>
      <Popup trigger={trigger} setTrigger={setTrigger}>
        Sign up for the waitlist!
      </Popup>
    </div>
  );
}
