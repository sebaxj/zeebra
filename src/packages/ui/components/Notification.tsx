import '../styles/Notification.css';

type NotificationProps = {
  title?: string;
  time?: string;
  text?: string;
  animationName?: string;
  iconSize?: string;
  iconAnimation?: string;
  className: string;
};

export const Notification = (props: NotificationProps) => {
  return (
    <div style={{ animationName: props.animationName, width: props.notificationWidth }} className={props.className}>
      <div className="inner-notification">
        <img
          src="../zeebra.webp"
          alt="Zeebra Logo"
          width={props.iconSize}
          height={props.iconSize}
          className="icon-notification"
          style={{ animationName: props.iconAnimation }}
        />
        <div className="content-notification">
          <div className="header-notification">
            <div className="title-notification">{props.title}</div>
            <div className="time-notification">{props.time}</div>
          </div>
          <div className="text-notification">{props.text}</div>
        </div>
      </div>
    </div>
  );
};
