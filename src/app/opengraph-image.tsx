import { ImageResponse } from "next/og";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";

export const alt = "cylrcDM Studio — Social Smarter, Not Harder";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#0f0f0f",
          backgroundImage:
            "radial-gradient(circle at 82% 18%, rgba(250, 12, 247, 0.35) 0%, transparent 48%), radial-gradient(circle at 18% 88%, rgba(0, 114, 87, 0.55) 0%, transparent 52%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "999px",
                backgroundColor: "#fff100",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 900,
                color: "#0f0f0f",
              }}
            >
              DM
            </div>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
              }}
            >
              cylrcDM
            </span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "999px",
              backgroundColor: "#79ff72",
              fontSize: "15px",
              fontWeight: 800,
              color: "#0f0f0f",
              textTransform: "uppercase",
            }}
          >
            Official Meta Partner API
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "980px",
          }}
        >
          <div
            style={{
              fontSize: "84px",
              fontWeight: 900,
              lineHeight: 0.98,
              letterSpacing: "-0.04em",
              color: "#ffffff",
            }}
          >
            Social smarter, not harder.
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.35,
              color: "#d4d4d8",
              maxWidth: "860px",
            }}
          >
            Turn Instagram comments, Story replies, and new follows into automatic DM conversations that sell 24/7.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          {[
            { label: "Comment-to-DM", bg: "#fff100", fg: "#0f0f0f" },
            { label: "Follow to DM", bg: "#fa0cf7", fg: "#0f0f0f" },
            { label: "29 Templates", bg: "#27272a", fg: "#ffffff" },
            {
              label: PAID_PLANS_ENABLED
                ? "Flat $9/mo · Unlimited Contacts"
                : "100% Free · Unlimited Contacts",
              bg: "#27272a",
              fg: "#ffffff",
            },
          ].map((pill) => (
            <div
              key={pill.label}
              style={{
                display: "flex",
                padding: "12px 22px",
                borderRadius: "999px",
                backgroundColor: pill.bg,
                fontSize: "15px",
                fontWeight: 800,
                color: pill.fg,
                textTransform: "uppercase",
              }}
            >
              {pill.label}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
