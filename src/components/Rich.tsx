import { Fragment } from "react";

/**
 * Renders text where *words* become an italic accent and "\n" becomes a line break.
 * With `plain`, the *words* are set like the rest of the text (the redesigned sections use no
 * accent words); the asterisks stay in the dictionaries either way.
 */
export default function Rich({ text, plain = false }: { text: string; plain?: boolean }) {
  return text.split("\n").map((line, l) => (
    <Fragment key={l}>
      {l > 0 && <br />}
      {line.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") && part.endsWith("*") ? (
          plain ? (
            <Fragment key={i}>{part.slice(1, -1)}</Fragment>
          ) : (
            <em key={i}>{part.slice(1, -1)}</em>
          )
        ) : (
          part
        ),
      )}
    </Fragment>
  ));
}
