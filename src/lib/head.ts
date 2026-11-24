export const pageHead = (title: string, description: string) => () => ({
  meta: [
    { title: `${title} · Cozy Study Space` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Cozy Study Space` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
