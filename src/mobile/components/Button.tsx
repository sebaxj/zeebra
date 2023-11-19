import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#B6465F',
    shadowColor: '#000000',
    shadowOpacity: 0.8,
    shadowRadius: 2,
    shadowOffset: {
      height: 1,
      width: 1,
    },
    paddingVertical: verticalScale(12),
    paddingHorizontal: horizontalScale(32),
    flexDirection: 'row',
    gap: horizontalScale(10),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: moderateScale(8),
  },
  text: {
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Bold',
    color: '#FFFFFF',
  },
});

interface ButtonProps {
  text: string;
  onPress: () => void;
  children?: React.ReactNode;
  active?: boolean;
}

/**
 * Zeebra Button component
 */
export default function Button(props: ButtonProps): JSX.Element {
  const { text, children, onPress, active } = props;

  return (
    <TouchableOpacity
      style={{
        ...styles.container,
        backgroundColor: active ? styles.container.backgroundColor : '#7A7A7A',
      }}
      disabled={!active}
      onPress={onPress}
    >
      <Text style={styles.text}>{text}</Text>
      {children}
    </TouchableOpacity>
  );
}

Button.defaultProps = {
  active: true,
  children: null,
};
