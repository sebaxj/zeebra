import styles from '../styles/Header.module.css';
import { Button } from 'ui';

type HeaderProps = {
  setTrigger: (trigger: boolean) => void;
};

export default function Header(props: HeaderProps): JSX.Element {
  return (
    <div className={styles.container}>
      <section className={styles.header}>Zeebra</section>
      <Button onClick={() => props.setTrigger(true)}>Sign Up</Button>
    </div>
  );
}
