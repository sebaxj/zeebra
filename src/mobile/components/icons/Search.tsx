import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";
import PropTypes from "prop-types";
function SvgSearch(props: SvgProps) {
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
        d="M18.183 16.39c3.104-3.985 2.823-9.75-.84-13.415-3.968-3.967-10.4-3.967-14.367 0-3.968 3.968-3.968 10.4 0 14.367 3.663 3.664 9.43 3.945 13.415.841.017.02.035.039.054.057l5.387 5.388a1.27 1.27 0 1 0 1.796-1.796l-5.387-5.387a1.439 1.439 0 0 0-.058-.054ZM15.464 4.745A7.579 7.579 0 1 1 4.746 15.463 7.579 7.579 0 0 1 15.464 4.744Z"
        clipRule="evenodd"
      />
    </Svg>
  );
}
SvgSearch.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgSearch;
