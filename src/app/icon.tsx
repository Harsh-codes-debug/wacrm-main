import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#18130e",
          borderRadius: 7,
          border: "1px solid #a67c2e",
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M16 3.5L28.5 16L16 28.5L3.5 16L16 3.5Z"
            stroke="#dfbd76"
            strokeWidth="2.2"
          />
          <path
            d="M16 11.5L20.5 16L16 20.5L11.5 16L16 11.5Z"
            fill="#dfbd76"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
