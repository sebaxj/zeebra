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
        d="M8.25 0A2.25 2.25 0 0 0 6 2.25V3H3a3 3 0 0 0-3 3v10.5a3 3 0 0 0 3 3h18a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3h-3v-.75A2.25 2.25 0 0 0 15.75 0h-7.5ZM12 15a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5Zm0 2.25a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z"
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
