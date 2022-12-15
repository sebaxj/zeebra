import styles from '../styles/Header.module.css';

type HeaderProps = {
  setTrigger: (trigger: boolean) => void;
};

export default function Header(props: HeaderProps): JSX.Element {
  return (
    <div className={styles.container}>
      <section className={styles.header}>Zeebra</section>
      <button className={styles.button} onClick={() => props.setTrigger(true)}>
        Sign up
      </button>
    </div>
  );
}
