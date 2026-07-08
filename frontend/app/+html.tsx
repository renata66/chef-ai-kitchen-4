// @ts-nocheck
import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en" style={{ height: "100%" }}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <title>Chef AI — Professional Kitchen Assistant</title>
        <meta name="description" content="Chef AI turns family recipes into professional technical sheets any brigade can read — in 15 languages. Born in a Verona bottega, 1935." />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Chef AI" />
        <meta property="og:title" content="Chef AI — Professional Kitchen Assistant" />
        <meta property="og:description" content="Family recipes as professional technical sheets, in 15 languages. Verona, since 1935." />
        <meta property="og:image" content="https://images.unsplash.com/photo-1762033740723-7f826bafb5b6?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Chef AI — Professional Kitchen Assistant" />
        <meta name="twitter:image" content="https://images.unsplash.com/photo-1762033740723-7f826bafb5b6?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200" />
        {/*
          Disable body scrolling on web to make ScrollView components work correctly.
          If you want to enable scrolling, remove `ScrollViewStyleReset` and
          set `overflow: auto` on the body style below.
        */}
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              body > div:first-child { position: fixed !important; top: 0; left: 0; right: 0; bottom: 0; }
              [role="tablist"] [role="tab"] * { overflow: visible !important; }
              [role="heading"], [role="heading"] * { overflow: visible !important; }
            `,
          }}
        />
      </head>
      <body
        style={{
          margin: 0,
          height: "100%",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {children}
      </body>
    </html>
  );
}
