import React from 'react';
import { StyleSheet, TouchableOpacity, View, Text } from 'react-native';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';
import { Back } from './icons';

const styles = StyleSheet.create({
  header: {
    marginBottom: verticalScale(24),
    marginHorizontal: horizontalScale(17),
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: scaleFont(15),
    fontFamily: 'Righteous-Regular',
    alignSelf: 'center',
    letterSpacing: 1.5,
    color: '#000000',
  },
  backButton: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 1,
  },
});

interface CustomHeaderProps {
  title: string;
  onBack?: () => void;
  marginTop?: number;
}

/**
 * Zeebra header component for title of screen.
 */
export default function CustomHeader(props: CustomHeaderProps): JSX.Element {
  const { title, onBack, marginTop } = props;

  return (
    <View style={{ ...styles.header, marginTop }}>
      {onBack && (
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Back size={scaleFont(24)} color="#AAAABB" />
        </TouchableOpacity>
      )}
      <View style={styles.headerText}>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
    </View>
  );
}

CustomHeader.defaultProps = {
  onBack: undefined,
  marginTop: 0,
};
