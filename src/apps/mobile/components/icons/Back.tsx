import * as React from "react";
import Svg, { SvgProps, G, Path, Defs, ClipPath } from "react-native-svg";
import PropTypes from "prop-types";
function SvgBack(props: SvgProps) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <G clipPath="url(#Back_svg__a)">
        <Path
          fill={props.color}
          fillRule="evenodd"
          d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0Zm2.707 17.707a1 1 0 0 1-1.414 0l-5-4.999a1 1 0 0 1 0-1.415v-.001l5-5a1 1 0 1 1 1.414 1.415L10.414 12l4.293 4.293a1 1 0 0 1 0 1.414Z"
          clipRule="evenodd"
        />
      </G>
      <Defs>
        <ClipPath id="Back_svg__a">
          <Path fill="#fff" d="M0 0h24v24H0z" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
SvgBack.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgBack;
