import { ForwardedRef, forwardRef, useImperativeHandle, useRef } from 'react';
import styles from '~/styles/button.module.css';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  onClick?: () => Promise<void> | void;
  children: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
}

const Button: React.ForwardRefExoticComponent<
  ButtonProps & React.RefAttributes<HTMLButtonElement>
> = forwardRef((props: ButtonProps, ref: ForwardedRef<HTMLButtonElement>): JSX.Element => {
  const { children, ...attr } = props;
  const buttonRef = useRef<HTMLButtonElement>(null);

  // expose methods of the button ref to the parent component
  useImperativeHandle(ref, () => buttonRef.current!, [buttonRef]);

  return (
    <button ref={buttonRef} className={styles.button} {...attr}>
      {children}
    </button>
  );
});

Button.displayName = 'Button';
export default Button;
