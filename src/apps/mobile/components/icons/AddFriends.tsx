import * as React from "react";
import Svg, { SvgProps, G, Path, Defs, ClipPath } from "react-native-svg";
import PropTypes from "prop-types";
function SvgAddFriends(props: SvgProps) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <G clipPath="url(#AddFriends_svg__a)">
        <Path
          fill={props.color}
          fillRule="evenodd"
          d="M16 5.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0ZM19 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm.065-7.783a.5.5 0 0 1 .5.5v1.718h1.717a.5.5 0 1 1 0 1h-1.717v1.848a.5.5 0 1 1-1 0v-1.848h-1.848a.5.5 0 0 1 0-1h1.848v-1.718a.5.5 0 0 1 .5-.5ZM20.7 24H.3a.301.301 0 0 1-.3-.302c.018-6.033.625-9.196 6.392-12.143a.308.308 0 0 1 .223-.022c3.133.908 4.017 1.05 6.281.202.24-.09.483.138.414.383-1.782 6.277 1.955 9.353 7.356 8.913a.307.307 0 0 1 .334.303V23.7a.3.3 0 0 1-.3.3Z"
          clipRule="evenodd"
        />
      </G>
      <Defs>
        <ClipPath id="AddFriends_svg__a">
          <Path fill="#fff" d="M0 0h24v24H0z" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
SvgAddFriends.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgAddFriends;
