import { Fragment } from "react";

/** A heading whose lines break only at its spaces, so no Thai word is cut in two. A phrase wider than the box still wraps. */
export default function Phrases({ children }: { children: string }) {
  return children.split(" ").map((phrase, i) => (
    <Fragment key={i}>{i > 0 && " "}<span className="inline-block">{phrase}</span></Fragment>
  ));
}
