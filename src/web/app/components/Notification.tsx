import styles from '~/styles/notification.module.css';

export default function Notification({ message }: { message: string }): JSX.Element {
  return (
    <div className={styles.container}>
      <img src={'/zeebra.webp'} width={50} height={50} />
      <div className="flex flex-col justify-center flex-grow">
        <div className="flex flex-row justify-between items-center">
          <div className="font-bold">Zeebra</div>
          <div className={styles.time}>30s ago</div>
        </div>
        <div className={styles.message}>{message}</div>
      </div>
    </div>
  );
}
