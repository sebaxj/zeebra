import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";
import PropTypes from "prop-types";
function SvgNotification(props: SvgProps) {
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
        d="M11 1a1 1 0 1 0-2 0v1.07A7.002 7.002 0 0 0 3 9v3c-.101 2.643-1.22 3.738-2.06 4.563-.491.481-.888.87-.934 1.42-.124 1.494 1.733 2.15 2.994 1.995V20h14c1.264.155 3.125-.503 3-2-.046-.552-.444-.942-.935-1.424C18.22 15.749 17.102 14.65 17 12V9a7.002 7.002 0 0 0-6-6.93V1Zm-1 23a4.002 4.002 0 0 1-3.874-3h7.748A4.002 4.002 0 0 1 10 24Z"
        clipRule="evenodd"
      />
    </Svg>
  );
}
SvgNotification.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgNotification;
