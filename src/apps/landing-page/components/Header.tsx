import styles from '../styles/Header.module.css';
import { Button } from 'ui';

function printHello() {
  console.log('hello');
}

type HeaderProps = {
  numUsers: number;
};

export default function Header(props: HeaderProps): JSX.Element {
  return (
    <div className={styles.container}>
      <section className={styles.header}>Zeebra</section>
      <button className={styles.button} onClick={printHello}>
        Sign up
      </button>
      <section className={styles.numUsers}>{props.numUsers} users have signed up for the waitlist so far!</section>
    </div>
  );
}
