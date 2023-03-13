import { BlurView } from '@react-native-community/blur';
import React from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { moderateScale, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    borderTopRightRadius: moderateScale(20),
    borderTopLeftRadius: moderateScale(20),
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowRadius: 5,
    shadowOpacity: 0.3,
    flex: 1,
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(248, 248, 255, 0.9)',
  },
  pullBar: {
    position: 'absolute',
    height: verticalScale(5),
    width: moderateScale(40),
    backgroundColor: '#E0E0E0',
    borderRadius: moderateScale(5),
    alignSelf: 'center',
    marginTop: verticalScale(10),
  },
});

interface ProfileProps {
  children: React.ReactNode;
  onClose?: () => void;
  disableCloseButton?: boolean;
}

function Modal(props: ProfileProps): JSX.Element {
  const { children, onClose, disableCloseButton } = props;
  const [fullHeight, setFullHeight] = React.useState<boolean>(false);
  const [animatedCardHeight, setAnimatedCardHeight] = React.useState<Animated.Value>(
    new Animated.Value(Dimensions.get('window').height * 0.5),
  );
  const [cardTransistion, setCardTransistion] = React.useState<Animated.Value>(
    new Animated.Value(0),
  );

  const flingUp = Gesture.Fling()
    .direction(Directions.UP)
    .onStart(() => {
      setFullHeight(true);
      Animated.spring(animatedCardHeight, {
        toValue: Dimensions.get('window').height * 0.8,
        speed: 10,
        useNativeDriver: false,
      }).start();
    });
  const flingDown = Gesture.Fling()
    .direction(Directions.DOWN)
    .onStart(() => {
      if (fullHeight) {
        Animated.spring(animatedCardHeight, {
          toValue: Dimensions.get('window').height * 0.5,
          useNativeDriver: false,
        }).start(() => setFullHeight(false));
      } else if (!disableCloseButton) {
        Animated.spring(cardTransistion, {
          toValue: verticalScale(420),
          useNativeDriver: false,
        }).start(() => onClose && onClose());
      }
    });
  const composedGestures = Gesture.Race(flingUp, flingDown);

  return (
    <GestureDetector gesture={composedGestures}>
      <Animated.View
        style={{
          ...styles.container,
          height: animatedCardHeight,
          transform: [{ translateY: cardTransistion }],
        }}
      >
        <View style={styles.content}>
          <View style={styles.background} />
          <BlurView
            style={{ flex: 1 }}
            reducedTransparencyFallbackColor="rgba(248, 248, 255, 0.9)"
            blurType="light"
            blurAmount={2}
          >
            <View style={styles.pullBar} />
            {children}
          </BlurView>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

Modal.defaultProps = {
  disableCloseButton: false,
  onClose: () => {},
};

export default Modal;
