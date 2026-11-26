import { HONGLOU_SLUG } from "@/lib/honglou";
import { pageSaveOwner } from "@/lib/save-owner";
import { notFound } from "next/navigation";
import { PlayClient } from "@/components/PlayClient";
import { getSession, history } from "@/lib/db";
import { findStory } from "@/lib/seed";
import type { GameState } from "@/lib/types";
import { savedStoryChoices, visibleWutanMessage, WUTAN_SLUG } from "@/lib/wutan";

export const dynamic = "force-dynamic";

export default async function PlayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = getSession(id, await pageSaveOwner());
  if (!session) notFound();
  const story = findStory(session.story_slug);
  if (!story) notFound();

  const state = JSON.parse(session.state_json) as GameState;
  const rows = history(session.id, session.head_id, state.edition ? 32 : Infinity);

  return (
    <PlayClient
      sessionId={session.id}
      mode={session.mode}
      scripted={story.slug === WUTAN_SLUG || story.slug === HONGLOU_SLUG}
      title={session.title}
      story={{
        slug: story.slug,
        title: story.title,
        characters: story.characters,
        chatWith: story.chatWith,
        cover: story.cover,
      }}
      initialState={state}
      memory={session.memory}
      turn={session.turn}
      initialMessages={rows.filter((message) => session.story_slug !== WUTAN_SLUG || visibleWutanMessage(message)).map((m) => ({
        id: m.id,
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
        scene: m.state_json ? (JSON.parse(m.state_json) as GameState).scene : undefined,
        choices: savedStoryChoices(session.story_slug, m),
      }))}
    />
  );
}
