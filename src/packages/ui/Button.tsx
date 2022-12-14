import * as React from 'react';

type ButtonProps = {
  children: React.ReactNode;
  onClick: () => void;
};

export const Button = (props: ButtonProps) => {
  return <button onClick={props.onClick}>{props.children}</button>;
};
