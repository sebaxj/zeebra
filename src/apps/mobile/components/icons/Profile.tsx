import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";
const SvgProfile = (props: SvgProps) => (
  <Svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 16 16"
    {...props}
  >
    <Path fill={props.color} d="M0 0h16v16H0z" />
  </Svg>
);
export default SvgProfile;
