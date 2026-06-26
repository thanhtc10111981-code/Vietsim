"use client";

import React from "react";

export default function SafeClientOrigin() {
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  return <>{origin}</>;
}
