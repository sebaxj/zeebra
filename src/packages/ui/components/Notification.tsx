import '../styles/Notification.css';

type NotificationProps = {
  children?: React.ReactNode;
  onClick?: () => void;
};

export const Notification = (props: NotificationProps) => {
  return (
    <div className="notification">
      <div className="inner">
        <img src="../zeebra.png" alt="Zeebra Logo" className="icon" />
        <div className="content">
          <div className="header">
            <div className="title">Zeebra</div>
            <div className="time">2m ago</div>
          </div>
          <div className="text">Be a part of the moment.</div>
        </div>
      </div>
    </div>
  );
};
