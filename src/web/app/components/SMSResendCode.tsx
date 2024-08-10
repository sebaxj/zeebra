import { useEffect, useState } from 'react';
import Touchable from './Touchable';
import { useResendSmsCode } from '~/utils/hooks';

interface Props {
  phoneCountryCode: string;
  phoneNumber: string;
}

export default function SMSResendCode({ phoneCountryCode, phoneNumber }: Props): JSX.Element {
  const [resendCodeTimer, setResendCodeTimer] = useState<number>(60);
  const [sent, setSent] = useState<boolean>(false);
  const [resendSmsCode, { error }] = useResendSmsCode();

  // allow code to be resent every 60 seconds
  useEffect(() => {
    if (resendCodeTimer > 0) {
      setTimeout(() => {
        setResendCodeTimer(resendCodeTimer - 1);
      }, 1000);
    }
  }, [resendCodeTimer]);

  if (sent) {
    return <div className="text-gray-1">Code sent!</div>;
  }

  return (
    <div className="text-gray-1 flex flex-row gap-1">
      Didn&apos;t get a code?
      {resendCodeTimer === 0 ? (
        <Touchable>
          <span
            className="text-blue-1"
            onClick={() => {
              resendSmsCode(phoneCountryCode, phoneNumber)
                .then(() => {
                  setSent(true);
                })
                .catch(() => {});
            }}
          >
            Resend
          </span>
        </Touchable>
      ) : (
        <span>Resend in {resendCodeTimer}s...</span>
      )}
    </div>
  );
}
