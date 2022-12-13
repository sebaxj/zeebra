import styles from '../styles/Header.module.css';

type HeaderProps = {
  numUsers: number;
};

export default function Header(props: HeaderProps): JSX.Element {
  return (
    <div className={styles.container}>
      <section className={styles.header}>Zeebra</section>
      <section className={styles.numUsers}>{props.numUsers} users have signed up for the waitlist so far!</section>
    </div>
  );
}
