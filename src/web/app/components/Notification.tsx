import styles from '~/styles/notification.module.css';

export default function Notification({ message }: { message: string }): JSX.Element {
  return (
    <div className={styles.container}>
      <img src={'https://www.w3schools.com/images/colorpicker2000.png'} width={40} height={40} />
      <div className={styles.textContainer}>
        <div className={styles.titleContainer}>
          <div className={styles.title}>Zeebra</div>
          <div className={styles.time}>30s ago</div>
        </div>
        <div className={styles.message}>{message}</div>
      </div>
    </div>
  );
}
