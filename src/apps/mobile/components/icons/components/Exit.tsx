import * as React from "react";
import Svg, { SvgProps, G, Path, Defs, ClipPath } from "react-native-svg";

function Exit(props: SvgProps) {
  return (
    <Svg
      width="inherit"
      height="inherit"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <G clipPath="url(#prefix__clip0_10_105)">
        <Path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12zm-4.598-7.715a1.133 1.133 0 010-1.602l2.984-2.984L7.74 9.05A1.133 1.133 0 019.34 7.449l2.647 2.648 2.648-2.648a1.133 1.133 0 011.602 1.602l-2.648 2.648 2.985 2.984a1.133 1.133 0 11-1.603 1.602L11.988 13.3l-2.984 2.984a1.133 1.133 0 01-1.602 0z"
          fill={props.color}
        />
      </G>
      <Defs>
        <ClipPath id="prefix__clip0_10_105">
          <Path fill="#fff" d="M0 0h24v24H0z" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}

export default Exit;
