import * as React from 'react';
import '../styles/Button.css';

type ButtonProps = {
  children: React.ReactNode;
  onClick: () => void;
};

export const Button = (props: ButtonProps) => {
  return (
    <button className="button" onClick={props.onClick}>
      {props.children}
    </button>
  );
};
