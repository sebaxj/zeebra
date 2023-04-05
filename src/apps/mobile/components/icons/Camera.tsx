import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";
import PropTypes from "prop-types";
function SvgCamera(props: SvgProps) {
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
        d="M9.5 6A1.5 1.5 0 0 0 8 7.5V8H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2v-.5A1.5 1.5 0 0 0 14.5 6h-5ZM12 16a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm0 1.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
        clipRule="evenodd"
      />
    </Svg>
  );
}
SvgCamera.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgCamera;
