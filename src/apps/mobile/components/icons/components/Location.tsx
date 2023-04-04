import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";

function Location(props: SvgProps) {
  return (
    <Svg
      width="inherit"
      height="inherit"
      viewBox="0 0 16 21"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16 8c0 .069 0 .137-.003.205.023.723-.097 1.459-.38 2.25a7.974 7.974 0 01-1.158 2.267c-1.233 1.92-3.262 4.242-6.287 7.34a.2.2 0 01-.18.057.2.2 0 01-.177-.056c-3.036-3.115-5.066-5.444-6.295-7.37a7.975 7.975 0 01-1.13-2.22c-.288-.798-.41-1.54-.387-2.268A8 8 0 1116 8zm-8 4a4 4 0 100-8 4 4 0 000 8z"
        fill={props.color}
      />
    </Svg>
  );
}

export default Location;
