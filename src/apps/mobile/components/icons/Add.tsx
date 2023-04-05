import * as React from "react";
import Svg, { SvgProps, G, Path, Defs, ClipPath } from "react-native-svg";
import PropTypes from "prop-types";
function SvgAdd(props: SvgProps) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <G clipPath="url(#Add_svg__a)">
        <Path
          fill={props.color}
          fillRule="evenodd"
          d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16ZM8 3.548c.384 0 .696.311.696.696v3.06h3.06a.696.696 0 1 1 0 1.392h-3.06v3.06a.696.696 0 1 1-1.392 0v-3.06h-3.06a.696.696 0 0 1 0-1.392h3.06v-3.06c0-.385.312-.696.696-.696Z"
          clipRule="evenodd"
        />
      </G>
      <Defs>
        <ClipPath id="Add_svg__a">
          <Path fill="#fff" d="M0 0h16v16H0z" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
SvgAdd.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgAdd;
