import * as React from "react";
import type { SVGProps } from "react";
import PropTypes from "prop-types";
function SvgForward(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <g clipPath="url(#Forward_svg__a)">
        <path
          fill={props.color}
          fillRule="evenodd"
          d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12M9.293 6.293a1 1 0 0 1 1.414 0l5 4.999v.001a1 1 0 0 1 0 1.414v.001l-5 5a1 1 0 0 1-1.414-1.415L13.586 12 9.293 7.707a1 1 0 0 1 0-1.414"
          clipRule="evenodd"
        />
      </g>
      <defs>
        <clipPath id="Forward_svg__a">
          <path fill="#fff" d="M24 24H0V0h24z" />
        </clipPath>
      </defs>
    </svg>
  );
}
SvgForward.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgForward;
