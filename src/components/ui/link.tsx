"use client";

import * as React from "react";
import NextLink from "next/link";

export function Link({
  href,
  children,
  className,
  ...props
}: React.ComponentProps<typeof NextLink>) {
  return (
    <NextLink href={href} className={className} {...props}>
      {children}
    </NextLink>
  );
}