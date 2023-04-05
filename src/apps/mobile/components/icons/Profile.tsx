import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";
import PropTypes from "prop-types";
function SvgProfile(props: SvgProps) {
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
        d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm2.75-10.95a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0Zm1.5 6.45c0 1.38-1.903 2.5-4.25 2.5s-4.25-1.12-4.25-2.5C7.728 13.87 9.63 12.743 12 13c2.405-.231 4.293.95 4.25 2.5Z"
        clipRule="evenodd"
      />
    </Svg>
  );
}
SvgProfile.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgProfile;
