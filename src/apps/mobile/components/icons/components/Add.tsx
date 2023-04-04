import * as React from "react";
import Svg, { SvgProps, G, Path, Defs, ClipPath } from "react-native-svg";

function Add(props: SvgProps) {
  return (
    <Svg
      width="inherit"
      height="inherit"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <G clipPath="url(#prefix__clip0_9_87)">
        <Path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M8 16A8 8 0 108 0a8 8 0 000 16zM8 3.548c.384 0 .696.311.696.696v3.06h3.06a.696.696 0 110 1.392h-3.06v3.06a.696.696 0 11-1.392 0v-3.06h-3.06a.696.696 0 010-1.392h3.06v-3.06c0-.385.312-.696.696-.696z"
          fill={props.color}
        />
      </G>
      <Defs>
        <ClipPath id="prefix__clip0_9_87">
          <Path fill="#fff" d="M0 0h16v16H0z" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}

export default Add;
