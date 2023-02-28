import '../styles/Button.css';

type ButtonProps = {
  children: React.ReactNode;
  onClick?: () => void;
  buttonType?: 'button' | 'submit' | 'reset';
  width?: string;
};

export const Button = (props: ButtonProps) => {
  return (
    <button
      className="button"
      style={{ width: props.width }}
      onClick={props.onClick}
      type={props.buttonType}
    >
      {props.children}
    </button>
  );
};
