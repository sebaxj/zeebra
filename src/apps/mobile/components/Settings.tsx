import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { TextInput } from 'react-native-gesture-handler';
import { Avatar } from 'react-native-ios-kit';
import { launchImageLibrary } from 'react-native-image-picker';
import { updateProfilePicture, updateUser, updateUserPassword } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { horizontalScale, moderateScale, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import CustomHeader from './CustomHeader';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    width: '100%',
  },
  updateButton: {
    backgroundColor: '#EC555E',
    padding: 2,
    height: verticalScale(40),
    fontSize: moderateScale(16),
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  actionButton: {
    borderColor: '#EC555E',
    borderWidth: 2,
    borderRadius: moderateScale(8),
    paddingVertical: verticalScale(2),
    paddingHorizontal: horizontalScale(30),
    height: verticalScale(40),
    fontSize: moderateScale(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flex: 1,
    width: '100%',
    borderBottomColor: '#DEDEDE',
    borderBottomWidth: moderateScale(1),
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldSection: {
    flex: 2,
  },
  changeProfilePictureButton: {
    marginTop: verticalScale(10),
  },
  changeProfilePictureButtonText: {
    color: '#0000FF',
    fontSize: moderateScale(12),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  profileSection: {
    borderBottomColor: '#DEDEDE',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: horizontalScale(10),
    paddingVertical: verticalScale(10),
    paddingHorizontal: horizontalScale(10),
  },
  changePasswordSection: {
    borderBottomColor: '#DEDEDE',
    borderBottomWidth: 1,
    flexDirection: 'column',
    width: '100%',
  },
  changePasswordSubsection: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: horizontalScale(10),
    paddingVertical: verticalScale(10),
    paddingHorizontal: horizontalScale(10),
  },
  changePasswordSectionText: {
    width: '30%',
    fontSize: moderateScale(14),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  profileSectionText: {
    width: '25%',
    fontSize: moderateScale(14),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  input: {
    fontSize: moderateScale(14),
    width: '75%',
    fontFamily: 'SpaceGrotesk-Regular',
  },
  actionButtonContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: verticalScale(20),
  },
  actionButtonView: {
    width: '60%',
  },
  errorTextContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: verticalScale(15),
  },
  errorText: {
    color: '#FF0000',
    fontSize: moderateScale(12),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  successTextContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: verticalScale(15),
  },
  successText: {
    color: '#228B22',
    fontSize: moderateScale(12),
    fontFamily: 'SpaceGrotesk-Regular',
  },
});

type SettingsProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'Settings'>;

function Settings(props: SettingsProps): JSX.Element {
  const {
    route: {
      params: { data },
    },
    navigation,
  } = props;
  const auth = useAuth();
  const [user, setUser] = React.useState<User>(data);
  const [profilePicture, setProfilePicture] = React.useState<string>(user.profilePicture);
  const [firstName, setFirstName] = React.useState<string>(user.firstName);
  const [lastName, setLastName] = React.useState<string>(user.lastName);
  const [username, setUsername] = React.useState<string>(user.username);
  const [isPrivate, setIsPrivate] = React.useState<boolean>(user.private);
  // const toggleSwitch = () => setIsPrivate((previousState) => !previousState);
  const [oldPassword, setOldPassword] = React.useState<string>('');
  const [newPassword, setNewPassword] = React.useState<string>('');
  const [confirmPassword, setConfirmPassword] = React.useState<string>('');
  const [error, setError] = React.useState<string>('');
  const [success, setSuccess] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);

  if (loading) return <Loading />;

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader
        title="SETTINGS"
        onBack={() => navigation.goBack()}
        marginTop={verticalScale(12)}
      />
      <View style={styles.contentContainer}>
        <View style={styles.header}>
          <Avatar
            size={moderateScale(100)}
            url={`https://cdn.zeebra.app/profile-pictures/${profilePicture}-250`}
          />
          <TouchableOpacity
            style={styles.changeProfilePictureButton}
            onPress={() => {
              launchImageLibrary(
                { mediaType: 'photo', quality: 0.8, maxWidth: 1000, maxHeight: 1000 },
                (response: {
                  didCancel: boolean;
                  errorCode: unknown;
                  errorMessage: string;
                  assets: {
                    base64?: number[];
                    uri: string;
                    width: number;
                    height: number;
                    fileSize: number;
                    timestamp: unknown;
                    id: string;
                  }[];
                }) => {
                  if (!response.didCancel) {
                    setLoading(true);
                    updateProfilePicture(response.assets[0].uri, user.username)
                      .then((res: ApiResponse) => {
                        setProfilePicture(res.data.profilePicture);
                        setSuccess('Profile Picture updated successfully');
                        setLoading(false);
                      })
                      .catch((err) => {
                        setError(`${err}`);
                        setLoading(false);
                      });
                  }
                },
              );
            }}
          >
            <Text style={styles.changeProfilePictureButtonText}>Change Profile Picture</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.fieldSection}>
          <View style={styles.profileSection}>
            <Text style={styles.profileSectionText}>Username</Text>
            <TextInput style={styles.input} value={username} onChangeText={setUsername} />
          </View>
          <View style={styles.profileSection}>
            <Text style={styles.profileSectionText}>First Name</Text>
            <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />
          </View>
          <View style={styles.profileSection}>
            <Text style={styles.profileSectionText}>Last Name</Text>
            <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />
          </View>
          {/* <View style={styles.profileSection}>
            <Text style={styles.profileSectionText}>Private</Text>
            <Switch
              trackColor={{ false: '#3e3e3e', true: '#81b0ff' }}
              thumbColor="#f4f3f4"
              ios_backgroundColor="#3e3e3e"
              onValueChange={toggleSwitch}
              value={isPrivate}
            />
          </View> */}
          <View style={styles.changePasswordSection}>
            <View style={styles.changePasswordSubsection}>
              <Text style={styles.changePasswordSectionText}>Old Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Old Password"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="none"
                textContentType="password"
                onChangeText={(newText) => setOldPassword(newText)}
                value={oldPassword}
                secureTextEntry
                blurOnSubmit
              />
            </View>
            <View style={styles.changePasswordSubsection}>
              <Text style={styles.changePasswordSectionText}>New Password</Text>
              <TextInput
                style={styles.input}
                placeholder="New Password"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="none"
                textContentType="password"
                onChangeText={(newText) => setNewPassword(newText)}
                value={newPassword}
                secureTextEntry
                blurOnSubmit
              />
            </View>
            <View style={styles.changePasswordSubsection}>
              <Text style={styles.changePasswordSectionText}>New Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Confirm New Password"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="none"
                textContentType="password"
                onChangeText={(newText) => setConfirmPassword(newText)}
                value={confirmPassword}
                secureTextEntry
                blurOnSubmit
              />
            </View>
          </View>
        </View>
        {error ? (
          <View style={styles.errorTextContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        {success ? (
          <View style={styles.successTextContainer}>
            <Text style={styles.successText}>{success}</Text>
          </View>
        ) : null}
        <View style={styles.actionButtonContainer}>
          <View style={styles.actionButtonView}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                // verify input
                if (newPassword !== confirmPassword) {
                  // set error
                  setError('Passwords do not match');
                } else if (
                  !/(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})/.test(newPassword)
                ) {
                  // set error
                  setError(
                    'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
                  );
                } else {
                  // update password
                  setLoading(true);
                  updateUserPassword(auth.decodeJWT().id, { password: oldPassword, newPassword })
                    .then((response: ApiResponse) => {
                      setError('');
                      setOldPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                      setSuccess('Password updated successfully');
                      setLoading(false);
                    })
                    .catch((err: unknown) => {
                      setError(`${err}`);
                      setLoading(false);
                    });
                }
              }}
            >
              <Text
                style={{
                  color: '#EC555E',
                  fontSize: moderateScale(18),
                  fontFamily: 'SpaceGrotesk-Bold',
                }}
              >
                Change Password
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.actionButtonView}>
            <TouchableOpacity style={styles.actionButton} onPress={auth.signOut}>
              <Text
                style={{
                  color: '#EC555E',
                  fontSize: moderateScale(18),
                  fontFamily: 'SpaceGrotesk-Bold',
                }}
              >
                Log Out
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <TouchableOpacity
        style={styles.updateButton}
        onPress={() => {
          setLoading(true);
          updateUser(auth.decodeJWT().id, { username, firstName, lastName, private: isPrivate })
            .then((response: ApiResponse) => {
              setUser(response.data);
              setFirstName(response.data.firstName);
              setLastName(response.data.lastName);
              setUsername(response.data.username);
              setIsPrivate(response.data.private);
              setError('');
              setSuccess('Profile updated successfully');
              setLoading(false);
            })
            .catch((err: unknown) => {
              setError(`${err}`);
              setLoading(false);
            });
        }}
      >
        <Text
          style={{ color: '#FFFFFF', fontSize: moderateScale(18), fontFamily: 'SpaceGrotesk-Bold' }}
        >
          Update Profile
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

export default Settings;
