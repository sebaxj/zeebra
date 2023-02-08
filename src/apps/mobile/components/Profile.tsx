import React from 'react';
import { FlatList, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
  header: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DEDEDE',
  },
  text: {
    color: 'black',
    fontSize: 20,
  },
  profileInfo: {
    flex: 5,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DEDEDE',
  },
  postSection: {
    flex: 8,
  },
});

type ProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'SearchProfile'>;

function Profile(props: ProfileProps): JSX.Element {
  const {
    route: {
      params: { data },
    },
    navigation,
  } = props;
  const [posts, setPosts] = React.useState<Post[]>([]);

  React.useEffect(() => {});

  return (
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
  );
}

export default Profile;
