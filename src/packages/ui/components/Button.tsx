import '../styles/Button.css';

type ButtonProps = {
  children: React.ReactNode;
  onClick?: () => void;
  buttonType?: 'button' | 'submit' | 'reset';
  className?: string;
};

export const Button = (props: ButtonProps) => {
  return (
    <button className={props.className || 'button'} onClick={props.onClick} type={props.buttonType}>
      {props.children}
    </button>
  );
};
