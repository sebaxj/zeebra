import * as React from "react";
import Svg, { SvgProps, G, Path, Defs, ClipPath } from "react-native-svg";
import PropTypes from "prop-types";
function SvgAddInverted(props: SvgProps) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <G clipPath="url(#AddInverted_svg__a)">
        <Path
          fill={props.color}
          fillRule="evenodd"
          d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10Zm2 0c0 6.627-5.373 12-12 12S0 18.627 0 12 5.373 0 12 0s12 5.373 12 12ZM11.957 5.322a1 1 0 0 1 1 1v4.721h4.721a1 1 0 1 1 0 2h-4.721v4.635a1 1 0 1 1-2 0v-4.635H6.322a1 1 0 1 1 0-2h4.635V6.322a1 1 0 0 1 1-1Z"
          clipRule="evenodd"
        />
      </G>
      <Defs>
        <ClipPath id="AddInverted_svg__a">
          <Path fill="#fff" d="M0 0h24v24H0z" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
SvgAddInverted.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgAddInverted;
