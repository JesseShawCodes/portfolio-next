"use client";

import React, { useState } from "react";

function getPreview(text) {
  const normalized = text.replace(/\r\n/g, "\n");
  const firstLineBreak = normalized.indexOf("\n");

  if (firstLineBreak === -1) {
    return { preview: normalized, hasMore: false };
  }

  const preview = normalized.slice(0, firstLineBreak).trimEnd();
  const remainder = normalized.slice(firstLineBreak + 1).trim();

  return {
    preview: preview || normalized,
    hasMore: remainder.length > 0,
  };
}

export default function ExpandableText({
  text,
  showMoreLabel = "Show more",
  showLessLabel = "Show less",
}) {
  const [expanded, setExpanded] = useState(false);
  const { preview, hasMore } = getPreview(text ?? "");

  if (!text) {
    return null;
  }

  const displayText = expanded || !hasMore ? text : preview;

  return (
    <div>
      <div style={{ whiteSpace: "pre-wrap" }}>{displayText}</div>
      {hasMore ? (
        <button
          type="button"
          className="btn btn-link btn-sm p-0 mt-1 align-baseline"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
        >
          {expanded ? showLessLabel : showMoreLabel}
        </button>
      ) : null}
    </div>
  );
}
