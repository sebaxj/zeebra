import React from 'react';
import Entypo from 'react-native-vector-icons/Entypo';
import { StyleSheet, TouchableOpacity, View, Text } from 'react-native';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  header: {
    marginBottom: verticalScale(24),
    marginHorizontal: horizontalScale(17),
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerSection: {
    flex: 1,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: scaleFont(15),
    fontFamily: 'Righteous-Regular',
    alignSelf: 'center',
    letterSpacing: 1.5,
  },
  backButton: {
    width: horizontalScale(24),
    height: horizontalScale(24),
    borderRadius: horizontalScale(12),
    backgroundColor: '#AAAABB',
  },
});

interface CustomHeaderProps {
  title: string;
  onBack?: () => void;
  marginTop?: number;
}

export default function CustomHeader(props: CustomHeaderProps): JSX.Element {
  const { title, onBack, marginTop } = props;

  return (
    <View style={{ ...styles.header, marginTop }}>
      <View style={styles.headerSection}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Entypo name="chevron-left" size={scaleFont(24)} color="#F8F8FF" />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.headerSection}>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      <View style={styles.headerSection} />
    </View>
  );
}

CustomHeader.defaultProps = {
  onBack: undefined,
  marginTop: 0,
};
