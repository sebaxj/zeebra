import React from 'react';
import {FlatList, SafeAreaView, ScrollView, StyleSheet, Text, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {useNavigation} from '@react-navigation/native';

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
    maxHeight: 50,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DEDEDE',
  },
  text: {
    color: 'black',
    fontSize: 20,
  },
  profileInfo: {
    height: 300,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DEDEDE',
  },
});

type ProfileProps = {
  username: string;
};

function Profile(props: ProfileProps): JSX.Element {
  const {username} = props;
  const navigation = useNavigation();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.text}>{username}</Text>
        <MaterialIcons name="menu" size={30} onPress={() => navigation.navigate('Settings')} />
      </View>
      <View style={styles.profileInfo}>
        <Text style={styles.text}>Profile Information</Text>
      </View>
      <FlatList
        data={[{_id: '12345', data: 'test'}]}
        renderItem={({item}) => <Text>{item.data}</Text>}
        keyExtractor={item => item._id}
      />
    </SafeAreaView>
  );
}

export default Profile;
