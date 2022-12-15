import styles from '../styles/Footer.module.css';

type FooterProps = {
  numUsers: number;
};

export default function Footer(props: FooterProps): JSX.Element {
  return (
    <div className={styles.container}>
      <section className={styles.footer}>{props.numUsers} users have signed up for the waitlist so far!</section>
    </div>
  );
}
