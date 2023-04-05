import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";
import PropTypes from "prop-types";
function SvgLocation(props: SvgProps) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <Path
        fill={props.color}
        fillRule="evenodd"
        d="M16 8c0 .069 0 .137-.003.205.023.723-.097 1.459-.38 2.25a7.974 7.974 0 0 1-1.158 2.267c-1.233 1.92-3.262 4.242-6.287 7.34a.2.2 0 0 1-.18.057.2.2 0 0 1-.177-.056c-3.036-3.115-5.066-5.444-6.295-7.37a7.975 7.975 0 0 1-1.13-2.22c-.288-.798-.41-1.54-.387-2.268A8 8 0 1 1 16 8Zm-8 4a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
        clipRule="evenodd"
      />
    </Svg>
  );
}
SvgLocation.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgLocation;
