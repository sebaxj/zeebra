import * as React from 'react';
import { Button } from 'ui';
import '../styles/Popup.css';

type PopupProps = {
  children: React.ReactNode;
  trigger: boolean;
  setTrigger: (trigger: boolean) => void;
};

/**
 * Popup component
 * @param {React.ReactNode} children
 * @param {boolean} trigger - if trigger is true, return Popup. Else, return nothing
 * @param {(boolean) => void} setTrigger - set trigger to false when user clicks outside of Popup
 * @returns {JSX.Element} return Popup
 */
export const Popup = (props: PopupProps): JSX.Element | '' => {
  return props.trigger ? (
    <div className="container">
      <div className="inner">
        {props.children}
        <div className="footer">
          <Button onClick={() => props.setTrigger(false)}>Cancel</Button>
          <Button onClick={() => props.setTrigger(true)}>Sign Up</Button>
        </div>
      </div>
    </div>
  ) : (
    ''
  );
};
