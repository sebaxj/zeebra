import { Button } from './index';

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
    <div
      style={{
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100%',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          position: 'relative',
          padding: '32px',
          width: '100%',
          maxWidth: '640px',
          backgroundColor: '#fff',
          borderRadius: '16px',
        }}
      >
        <Button onClick={() => props.setTrigger(false)}>Close</Button>
        {props.children}
      </div>
    </div>
  ) : (
    ''
  );
};
