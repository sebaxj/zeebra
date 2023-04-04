import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";

function Profile(props: SvgProps) {
  return (
    <Svg
      width="inherit"
      height="inherit"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <Path fill={props.color} d="M0 0h16v16H0z" />
    </Svg>
  );
}

export default Profile;
