import React from 'react';
import { FlatList, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    height: 40,
    backgroundColor: 'red',
  },
});

// type ProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'SearchProfile'>;
interface ProfileProps {
  user: User;
  onCancel: () => void;
}

function Profile(props: ProfileProps): JSX.Element {
  const { user, onCancel } = props;
  const [posts, setPosts] = React.useState<Post[]>([]);

  React.useEffect(() => {
    // get posts for user with _id
  }, []);

  return (
    /*
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.text}>{data.username}</Text>
        <Text style={styles.text}>{`${data.firstName} ${data.lastName}`}</Text>
        <MaterialIcons name="menu" size={30} onPress={() => navigation.navigate('Settings')} />
      </View>
      <View style={styles.profileInfo}>
        <Text style={styles.text}>Profile Information</Text>
      </View>
      <View style={styles.postSection}>
        <FlatList
          data={[{ _id: '12345', data: 'test' }]}
          renderItem={({ item }) => <Text>{item.data}</Text>}
          keyExtractor={(item) => item._id}
        />
      </View>
    </SafeAreaView>
      */
    <SafeAreaView style={styles.container}>
      <Text>User</Text>
    </SafeAreaView>
  );
}

export default Profile;
