import * as React from 'react';

type ButtonProps = {
  children: React.ReactNode;
  onClick: () => void;
};

export const Button = (props: ButtonProps) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <button
        style={{
          backgroundColor: 'black',
          padding: '10px',
          marginLeft: 'auto',
          marginRight: 'auto',
          cursor: 'pointer',
          width: '90px',
          textAlign: 'center',
        }}
        onClick={props.onClick}
      >
        {props.children}
      </button>
    </div>
  );
};
