import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useGetAllUsersQuery, useGetFollowingQuery } from '../redux/features/apiSlice';
import { useAppSelector } from '../redux/hooks';
import keyExtractor from '../util/keyExtractors';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import UserListItem from './UserListItem';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: verticalScale(32),
    marginHorizontal: horizontalScale(16),
  },
  headerText: {
    fontSize: scaleFont(22),
    fontFamily: 'Righteous-Regular',
    textAlign: 'center',
    marginBottom: verticalScale(13),
    letterSpacing: 1.5,
  },
  bodyText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Regular',
    textAlign: 'center',
    marginBottom: verticalScale(13),
  },
});

/**
 * Onboarding modal component that is shown to new users on the map screen
 */
export default function OnboardingModal(): JSX.Element {
  // store users to follow in state
  const [users, setUsers] = React.useState<(User & { isFollowing: boolean })[]>([]);

  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;

  // get all Zeebra users
  const getAllUsersQueryResult = useGetAllUsersQuery();
  // get users that the current user is following in case they have used the app in the past
  const getFollowingQueryResult = useGetFollowingQuery(
    { id: jwt.id, userIds: [] },
    { skip: !getAllUsersQueryResult.isSuccess },
  );

  // for each Zeebra user, check if they are followed
  React.useEffect(() => {
    // if either query is loading or failed, return
    if (!getFollowingQueryResult.isSuccess || !getAllUsersQueryResult.isSuccess) return;

    // for each user check if the current user is following them
    const usersToFollow: User[] = getAllUsersQueryResult.data.filter(
      (user: User) =>
        !getFollowingQueryResult.data.some(
          (followingUser: PopulatedFollowingUserRelationship) =>
            user._id === followingUser.secondaryUserId._id,
        ),
    );

    setUsers(usersToFollow.map((user: User) => ({ ...user, isFollowing: false })));
  }, [
    getFollowingQueryResult.isSuccess,
    getAllUsersQueryResult.isSuccess,
    getAllUsersQueryResult.data,
    getFollowingQueryResult.data,
  ]);

  // return loading component if either query is loading
  if (getAllUsersQueryResult.isLoading || getFollowingQueryResult.isLoading) return <Loading />;

  return (
    <View style={styles.container}>
      <Text style={styles.headerText}>Welcome to Zeebra!</Text>
      <Text style={styles.bodyText}>
        It looks like this is the first time you&apos;ve opened our app. We recommend you add
        friends quickly below:
      </Text>
      <FlatList
        data={users}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => <UserListItem user={item} />}
      />
    </View>
  );
}
