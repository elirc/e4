function renderBlock(block: string, index: number) {
  if (block.startsWith("## ")) {
    return (
      <h2 key={index} className="mt-10 text-2xl font-semibold text-stone-900">
        {block.replace(/^##\s+/, "")}
      </h2>
    );
  }

  if (block.startsWith("# ")) {
    return (
      <h1 key={index} className="mt-10 text-4xl font-semibold text-stone-950">
        {block.replace(/^#\s+/, "")}
      </h1>
    );
  }

  return (
    <p key={index} className="text-lg leading-8 text-stone-700">
      {block}
    </p>
  );
}

export function MarkdownContent({ markdown }: { markdown: string }) {
  const blocks = markdown
    .split("\n\n")
    .map((value) => value.trim())
    .filter(Boolean);

  return <div className="space-y-5">{blocks.map(renderBlock)}</div>;
}
