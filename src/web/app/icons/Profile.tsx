import * as React from "react";
import type { SVGProps } from "react";
import PropTypes from "prop-types";
function SvgProfile(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size}
      height={props.size}
      fill="none"
      viewBox="0 0 24 24"
      {...props}
    >
      <path
        fill={props.color}
        fillRule="evenodd"
        d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12m4.125-16.425a4.125 4.125 0 1 1-8.25 0 4.125 4.125 0 0 1 8.25 0m2.25 9.675c0 2.07-2.854 3.75-6.375 3.75-3.52 0-6.375-1.68-6.375-3.75-.033-2.443 2.82-4.135 6.375-3.75 3.608-.347 6.439 1.425 6.375 3.75"
        clipRule="evenodd"
      />
    </svg>
  );
}
SvgProfile.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string,
};
export default SvgProfile;
