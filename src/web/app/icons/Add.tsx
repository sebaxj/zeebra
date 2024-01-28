import * as React from "react";
import type { SVGProps } from "react";
import PropTypes from "prop-types";
function SvgAdd(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <g clipPath="url(#Add_svg__a)">
        <path
          fill={props.color}
          fillRule="evenodd"
          d="M20.485 20.485c4.687-4.686 4.687-12.284 0-16.97-4.686-4.687-12.284-4.687-16.97 0-4.687 4.686-4.687 12.284 0 16.97 4.686 4.687 12.284 4.687 16.97 0m-8.706-2.204a1.133 1.133 0 0 1-1.133-1.133v-4.22H6.9a1.133 1.133 0 0 1 0-2.266h3.745V6.919a1.133 1.133 0 0 1 2.265 0v3.744h4.22a1.133 1.133 0 1 1 0 2.266h-4.22v4.22c0 .626-.507 1.133-1.132 1.133"
          clipRule="evenodd"
        />
      </g>
      <defs>
        <clipPath id="Add_svg__a">
          <path fill="#fff" d="M0 0h24v24H0z" />
        </clipPath>
      </defs>
    </svg>
  );
}
SvgAdd.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgAdd;
