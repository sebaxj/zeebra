import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, TextInput, Alert } from 'react-native';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useRegisterMutation } from '../redux/features/apiSlice';
import { RegistrationState } from '../redux/features/registrationSlice';
import { useAppSelector } from '../redux/hooks';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';
import Button from './Button';
import { Back, Forward } from './icons';
import Loading from './Loading';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '80%',
    gap: verticalScale(16),
  },
  innerContent: {
    height: verticalScale(54),
    gap: verticalScale(3),
  },
  errorText: {
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Regular',
    color: '#EC555E',
  },
  successText: {
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Regular',
    color: '#5FC999',
  },
  textInput: {
    borderBottomWidth: horizontalScale(2),
    borderBottomColor: '#DEDEDE',
    paddingVertical: verticalScale(4),
    fontSize: scaleFont(22),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  buttonContainer: {
    alignSelf: 'flex-end',
    width: '40%',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(3),
  },
  passwordRulesContainer: {
    gap: verticalScale(3),
    marginBottom: verticalScale(16),
  },
  passwordRulesHeader: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Regular',
    color: '#7A7A7A',
  },
  backButton: {
    position: 'absolute',
    top: verticalScale(60),
    left: horizontalScale(24),
  },
});

interface BasicInputProps {
  setStage: (newStage: 'firstName' | 'lastName' | 'username' | 'password') => void;
}

interface FirstNameInputProps extends BasicInputProps {
  firstName: string;
  setFirstName: (name: string) => void;
}

interface LastNameInputProps extends BasicInputProps {
  lastName: string;
  setLastName: (name: string) => void;
}

interface UsernameInputProps extends BasicInputProps {
  username: string;
  setUsername: (username: string) => void;
}

interface PasswordInputProps extends Omit<BasicInputProps, 'setStage'> {
  submit: () => void;
  password: string;
  setPassword: (password: string) => void;
}

interface ButtonContainerProps {
  text: string;
  onPress: () => void;
  active: boolean;
}

/**
 * Function to test if a first name is valid
 */
function firstNameChecker(firstName: string): string | null {
  if (firstName.length < 3) {
    return 'First name must be at least 3 characters';
  }
  if (/[^A-Za-z]/.test(firstName)) {
    return 'First name must only contain letters';
  }

  return null;
}

/**
 * Function to test if a last name is valid
 */
function lastNameChecker(lastName: string): string | null {
  if (lastName.length < 1) {
    return 'Last name must be at least 1 character';
  }
  if (/[^A-Za-z]/.test(lastName)) {
    return 'Last name must only contain letters';
  }

  return null;
}

/**
 * Function to test if a username is valid
 */
function usernameChecker(username: string): string | null {
  if (username.length < 3) {
    return 'Username must contain atleast 3 characters';
  }
  if (username.length > 20) {
    return 'Username must contain less than 20 characters';
  }
  if (!/^[a-zA-Z._]{3,20}$/.test(username)) {
    return 'Username must only contain letters, . and _';
  }

  return null;
}

/**
 * Password check object interface
 */
interface IPasswordCheck {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  special: boolean;
}

/**
 * Function to test if a password is valid
 */
function passwordChecker(password: string): IPasswordCheck {
  const passwordCheck: IPasswordCheck = {
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false,
  };

  // check each condition
  if (/(?=.{8,})/.test(password)) {
    passwordCheck.length = true;
  }
  if (/(?=.*[A-Z])/.test(password)) {
    passwordCheck.uppercase = true;
  }
  if (/(?=.*[a-z])/.test(password)) {
    passwordCheck.lowercase = true;
  }
  if (/(?=.*[0-9])/.test(password)) {
    passwordCheck.number = true;
  }
  if (/(?=.*[!@#\$%\^&\*])/.test(password)) {
    passwordCheck.special = true;
  }

  return passwordCheck;
}

/**
 * Button component wrapper
 */
function ButtonContainer(props: ButtonContainerProps): JSX.Element {
  const { text, onPress, active } = props;

  return (
    <View style={styles.buttonContainer}>
      <Button text={text} onPress={onPress} active={active}>
        <Forward size={scaleFont(16)} color="#FFFFFF" />
      </Button>
    </View>
  );
}

/**
 * Error text component
 */
function ErrorText(props: { error: string }): JSX.Element {
  const { error } = props;

  return (
    <View style={styles.errorContainer}>
      <MaterialIcons name="error-outline" size={scaleFont(16)} color="#EC555E" />
      <Text style={styles.errorText}>{error}</Text>
    </View>
  );
}

/**
 * Success text component
 */
function SuccessText(props: { text: string }): JSX.Element {
  const { text } = props;

  return (
    <View style={styles.errorContainer}>
      <MaterialIcons name="check-circle-outline" size={scaleFont(16)} color="#5FC999" />
      <Text style={styles.successText}>{text}</Text>
    </View>
  );
}

/**
 * First Name input component
 */
function FirstNameInput(props: FirstNameInputProps): JSX.Element {
  const { setStage, firstName, setFirstName } = props;
  const firstNameRef = React.useRef<TextInput>(null);
  const [error, setError] = React.useState<string>('');

  React.useEffect(() => {
    // initialize focus on firstNameRef
    firstNameRef.current?.focus();
  }, []);

  return (
    <View style={styles.content}>
      <View style={styles.innerContent}>
        <TextInput
          ref={firstNameRef}
          placeholder="First Name"
          placeholderTextColor="#AAAABB"
          spellCheck={false}
          autoCorrect={false}
          autoCapitalize="words"
          textContentType="givenName"
          onChangeText={(text) => {
            // check for error
            const firstNameCheck = firstNameChecker(text);
            if (firstNameCheck) {
              setError(firstNameCheck);
            } else {
              setError('');
            }
            setFirstName(text);
          }}
          value={firstName}
          enablesReturnKeyAutomatically
          returnKeyType="next"
          onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
          onSubmitEditing={() => {
            if (error) {
              return;
            }

            // firstName is valid
            setStage('lastName');
          }}
          style={styles.textInput}
        />
        {error && firstName.length > 0 && <ErrorText error={error} />}
      </View>
      <ButtonContainer
        text="Next"
        onPress={() => setStage('lastName')}
        active={!error && firstName.length > 0}
      />
    </View>
  );
}

/**
 * Last Name input component
 */
function LastNameInput(props: LastNameInputProps): JSX.Element {
  const { setStage, lastName, setLastName } = props;
  const lastNameRef = React.useRef<TextInput>(null);
  const [error, setError] = React.useState<string>('');

  React.useEffect(() => {
    // initialize focus on firstNameRef
    lastNameRef.current?.focus();
  }, []);

  return (
    <View style={styles.content}>
      <View style={styles.innerContent}>
        <TextInput
          ref={lastNameRef}
          placeholder="Last Name"
          placeholderTextColor="#AAAABB"
          spellCheck={false}
          autoCorrect={false}
          autoCapitalize="words"
          textContentType="givenName"
          onChangeText={(text) => {
            // check for error
            const lastNameCheck = lastNameChecker(text);
            if (lastNameCheck) {
              setError(lastNameCheck);
            } else {
              setError('');
            }
            setLastName(text);
          }}
          value={lastName}
          enablesReturnKeyAutomatically
          returnKeyType="next"
          onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
          onSubmitEditing={() => {
            if (error) return;

            // else, lastName is valid
            setStage('username');
          }}
          style={styles.textInput}
        />
        {error && lastName.length > 0 && <ErrorText error={error} />}
      </View>
      <ButtonContainer
        text="Next"
        onPress={() => setStage('username')}
        active={!error && lastName.length > 0}
      />
    </View>
  );
}

/**
 * Username input component
 */
function UsernameInput(props: UsernameInputProps): JSX.Element {
  const { setStage, username, setUsername } = props;
  const usernameRef = React.useRef<TextInput>(null);
  const [error, setError] = React.useState<string>('');

  React.useEffect(() => {
    // initialize focus on firstNameRef
    usernameRef.current?.focus();
  }, []);

  return (
    <View style={styles.content}>
      <View style={styles.innerContent}>
        <TextInput
          ref={usernameRef}
          placeholder="username"
          placeholderTextColor="#AAAABB"
          spellCheck={false}
          autoCorrect={false}
          autoCapitalize="none"
          textContentType="username"
          onChangeText={(text) => {
            // check for error
            const usernameCheck = usernameChecker(text);
            if (usernameCheck) {
              setError(usernameCheck);
            } else {
              setError('');
            }

            setUsername(text);
          }}
          value={username}
          enablesReturnKeyAutomatically
          returnKeyType="next"
          onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
          onSubmitEditing={() => {
            if (error) return;

            // else, username is valid
            setStage('password');
          }}
          style={styles.textInput}
        />
        {error && username.length > 0 && <ErrorText error={error} />}
      </View>
      <ButtonContainer
        text="Next"
        onPress={() => setStage('password')}
        active={!error && username.length >= 3}
      />
    </View>
  );
}

/**
 * Password input component
 */
function PasswordInput(props: PasswordInputProps): JSX.Element {
  const [confirmPassword, setConfirmPassword] = React.useState<string>('');
  const { submit, password, setPassword } = props;
  const passwordRef = React.useRef<TextInput>(null);
  const confirmPasswordRef = React.useRef<TextInput>(null);
  const [passwordError, setPasswordError] = React.useState<IPasswordCheck>({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false,
  });

  React.useEffect(() => {
    // initialize focus on firstNameRef
    passwordRef.current?.focus();
  }, []);

  return (
    <View style={styles.content}>
      <View style={styles.passwordRulesContainer}>
        <Text style={styles.passwordRulesHeader}>Password must contain atleast:</Text>
        {passwordError.length ? (
          <SuccessText text="8 characters" />
        ) : (
          <ErrorText error="8 characters" />
        )}
        {passwordError.uppercase ? (
          <SuccessText text="1 uppercase letter" />
        ) : (
          <ErrorText error="1 uppercase letter" />
        )}
        {passwordError.lowercase ? (
          <SuccessText text="1 lowercase letter" />
        ) : (
          <ErrorText error="1 lowercase letter" />
        )}
        {passwordError.number ? <SuccessText text="1 number" /> : <ErrorText error="1 number" />}
        {passwordError.special ? (
          <SuccessText text="1 special character (!@#$%^&*)" />
        ) : (
          <ErrorText error="1 special character (!@#$%^&*)" />
        )}
      </View>
      <TextInput
        ref={passwordRef}
        placeholder="password"
        placeholderTextColor="#AAAABB"
        spellCheck={false}
        autoCorrect={false}
        autoCapitalize="none"
        textContentType="newPassword"
        onChangeText={(text) => {
          // check for error
          setPasswordError(passwordChecker(text));
          setPassword(text);
        }}
        value={password}
        secureTextEntry
        enablesReturnKeyAutomatically
        returnKeyType="next"
        onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
        onSubmitEditing={() => confirmPasswordRef.current?.focus()}
        style={styles.textInput}
      />
      <View style={styles.innerContent}>
        <TextInput
          ref={confirmPasswordRef}
          placeholder="confirm password"
          placeholderTextColor="#AAAABB"
          spellCheck={false}
          autoCorrect={false}
          autoCapitalize="none"
          textContentType="newPassword"
          onChangeText={(text) => setConfirmPassword(text)}
          value={confirmPassword}
          secureTextEntry
          enablesReturnKeyAutomatically
          returnKeyType="next"
          onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
          onSubmitEditing={() => {
            if (
              !Object.keys(passwordError).some((key) => passwordError[key] === false) &&
              password.length > 0 &&
              confirmPassword === password
            ) {
              // submit registration
              submit();
            }
          }}
          style={styles.textInput}
        />
        {confirmPassword.length > 0 && confirmPassword !== password && (
          <ErrorText error="Passwords do not match" />
        )}
        {confirmPassword.length > 0 && confirmPassword === password && (
          <SuccessText text="Passwords match!" />
        )}
      </View>
      <ButtonContainer
        text="Go"
        onPress={() => submit()}
        active={
          !Object.keys(passwordError).some((key) => passwordError[key] === false) &&
          password.length > 0 &&
          password === confirmPassword
        }
      />
    </View>
  );
}

type RegistrationProps = NativeStackScreenProps<
  NavigationTypes.AuthenticationStackParamList,
  'Registration'
>;

/**
 * Entry point for the multi-step registration flow component
 */
export default function Registration(props: RegistrationProps): JSX.Element {
  const { navigation } = props;
  const [stage, setStage] = React.useState<'firstName' | 'lastName' | 'username' | 'password'>(
    'firstName',
  );
  const [firstName, setFirstName] = React.useState<string>('');
  const [lastName, setLastName] = React.useState<string>('');
  const [username, setUsername] = React.useState<string>('');
  const [password, setPassword] = React.useState<string>('');
  const [register, { isLoading, error }] = useRegisterMutation();
  const { phoneNumber, phoneCountryCode }: RegistrationState = useAppSelector(
    (state) => state.registration,
  );

  // handle errors
  React.useEffect(() => {
    if (error) {
      Alert.alert('Oops, our bad...', JSON.stringify(error), [
        { onPress: () => navigation.navigate('Login') },
      ]);
    }
  }, [error]);

  if (isLoading) {
    return <Loading />;
  }

  return (
    <View style={styles.container}>
      {stage !== 'firstName' && (
        <TouchableOpacity
          onPress={() => {
            if (stage === 'lastName') {
              setStage('firstName');
            } else if (stage === 'username') {
              setStage('lastName');
            } else if (stage === 'password') {
              setStage('username');
            }
          }}
          style={styles.backButton}
        >
          <Back size={scaleFont(24)} color="#AAAABB" />
        </TouchableOpacity>
      )}
      {stage === 'firstName' && (
        <FirstNameInput setStage={setStage} firstName={firstName} setFirstName={setFirstName} />
      )}
      {stage === 'lastName' && (
        <LastNameInput setStage={setStage} lastName={lastName} setLastName={setLastName} />
      )}
      {stage === 'username' && (
        <UsernameInput setStage={setStage} username={username} setUsername={setUsername} />
      )}
      {stage === 'password' && (
        <PasswordInput
          submit={() =>
            register({
              firstName,
              lastName,
              username,
              password,
              phoneNumber: phoneNumber as string,
              phoneCountryCode: phoneCountryCode as string,
            })
          }
          password={password}
          setPassword={setPassword}
        />
      )}
    </View>
  );
}
