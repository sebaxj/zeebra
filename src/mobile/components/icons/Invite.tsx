import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";
import PropTypes from "prop-types";
function SvgInvite(props: SvgProps) {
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
        d="M14.343 24c.825 0 1.409-.71 1.833-1.81l7.503-19.601c.206-.527.321-.997.321-1.386C24 .458 23.542 0 22.797 0c-.39 0-.86.115-1.386.32L1.707 7.87C.745 8.237 0 8.821 0 9.657c0 1.054.802 1.41 1.902 1.742l6.186 1.878c.733.23 1.145.207 1.638-.252L22.293 1.283c.149-.137.32-.114.435-.011.115.114.126.286-.011.435L11.02 14.32c-.447.47-.482.859-.264 1.627l1.822 6.048c.343 1.157.698 2.005 1.764 2.005Z"
      />
    </Svg>
  );
}
SvgInvite.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgInvite;
