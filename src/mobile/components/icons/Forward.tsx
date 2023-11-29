import * as React from "react";
import Svg, { SvgProps, G, Path, Defs, ClipPath } from "react-native-svg";
import PropTypes from "prop-types";
function SvgForward(props: SvgProps) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <G clipPath="url(#Forward_svg__a)">
        <Path
          fill={props.color}
          fillRule="evenodd"
          d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12ZM9.293 6.293a1 1 0 0 1 1.414 0l5 4.999v.001a1 1 0 0 1 0 1.414v.001l-5 5a1 1 0 0 1-1.414-1.415L13.586 12 9.293 7.707a1 1 0 0 1 0-1.414Z"
          clipRule="evenodd"
        />
      </G>
      <Defs>
        <ClipPath id="Forward_svg__a">
          <Path fill="#fff" d="M24 24H0V0h24z" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
SvgForward.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgForward;
