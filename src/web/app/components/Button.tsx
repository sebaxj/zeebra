import styles from '~/styles/button.module.css';

interface ButtonProps {
  onClick?: () => Promise<void>;
  children: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
}

export default function Button(props: ButtonProps): JSX.Element {
  const { children, ...attr } = props;

  return (
    <button className={styles.button} {...attr}>
      {children}
    </button>
  );
}
