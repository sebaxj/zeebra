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
        d="M20 10.004c0 .069 0 .137-.003.205.023.723-.097 1.46-.38 2.252a7.98 7.98 0 0 1-1.159 2.267c-1.232 1.922-3.26 4.245-6.286 7.345a.199.199 0 0 1-.18.057.2.2 0 0 1-.178-.057C8.78 18.957 6.75 16.627 5.52 14.699a7.98 7.98 0 0 1-1.13-2.22c-.288-.8-.41-1.541-.387-2.27A8.002 8.002 0 0 1 12 2c4.418.001 8 3.585 8 8.005Zm-8 4.002c2.21 0 4-1.792 4-4.002a4.001 4.001 0 1 0-4 4.002Z"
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
