"use client";

export function UserAvatar({
  initials,
  size = 32,
  className,
}: {
  initials: string;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={className ?? ""}
      style={{
        width: size,
        height: size,
        borderRadius: "9999px",
        backgroundColor: "#e2e8f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.max(size * 0.35, 12),
        fontWeight: 600,
        color: "#475569",
        textTransform: "uppercase",
        overflow: "hidden",
      }}
    >
      {initials}
    </div>
  );
}
