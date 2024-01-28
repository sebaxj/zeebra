import * as React from "react";
import type { SVGProps } from "react";
import PropTypes from "prop-types";
function SvgExit(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <g clipPath="url(#Exit_svg__a)">
        <path
          fill={props.color}
          fillRule="evenodd"
          d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12m-4.598-7.715a1.133 1.133 0 0 1 0-1.602l2.984-2.984L7.74 9.05A1.133 1.133 0 0 1 9.34 7.449l2.647 2.648 2.648-2.648a1.133 1.133 0 0 1 1.602 1.602l-2.648 2.648 2.985 2.984a1.133 1.133 0 1 1-1.603 1.602L11.988 13.3l-2.984 2.984a1.133 1.133 0 0 1-1.602 0"
          clipRule="evenodd"
        />
      </g>
      <defs>
        <clipPath id="Exit_svg__a">
          <path fill="#fff" d="M0 0h24v24H0z" />
        </clipPath>
      </defs>
    </svg>
  );
}
SvgExit.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgExit;
