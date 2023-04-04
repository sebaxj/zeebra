import * as React from "react";
import Svg, { SvgProps, Path } from "react-native-svg";

function Search(props: SvgProps) {
  return (
    <Svg
      width="inherit"
      height="inherit"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M18.183 16.39c3.104-3.985 2.823-9.75-.84-13.415-3.968-3.967-10.4-3.967-14.367 0-3.968 3.968-3.968 10.4 0 14.367 3.663 3.664 9.43 3.945 13.415.841.017.02.035.039.054.057l5.387 5.388a1.27 1.27 0 101.796-1.796l-5.387-5.387a1.439 1.439 0 00-.058-.054zM15.464 4.745A7.579 7.579 0 114.746 15.463 7.579 7.579 0 0115.464 4.744z"
        fill={props.color}
      />
    </Svg>
  );
}

export default Search;
