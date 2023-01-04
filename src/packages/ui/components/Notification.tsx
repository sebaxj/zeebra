import '../styles/Notification.css';

type NotificationProps = {
  title?: string;
  time?: string;
  text?: string;
  animationName?: string;
  notificationWidth?: string;
};

export const Notification = (props: NotificationProps) => {
  return (
    <div className="notification" style={{ animationName: props.animationName, width: props.notificationWidth }}>
      <div className="inner">
        <img src="../zeebra.png" alt="Zeebra Logo" className="icon" />
        <div className="content">
          <div className="header">
            <div className="title">{props.title}</div>
            <div className="time">{props.time}</div>
          </div>
          <div className="text">{props.text}</div>
        </div>
      </div>
    </div>
  );
};
