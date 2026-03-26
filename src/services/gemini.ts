import { Flashcard, StudyContent } from "../types";

export async function generateStudyMaterials(content: string, type: 'pdf' | 'youtube'): Promise<StudyContent> {
  const response = await fetch("/api/ai/study-materials", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, type })
  });

  if (!response.ok) {
    throw new Error("Failed to generate study materials via OpenRouter");
  }

  const data = await response.json();
  
  return {
    notes: data.notes,
    flashcards: data.flashcards.map((f: any, i: number) => ({ ...f, id: String(i) })),
    flowchartData: data.flowchartData,
    relatedVideos: data.relatedVideos.map((v: any) => ({
      title: v.title,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(v.searchQuery || v.title)}`,
      thumbnail: `https://picsum.photos/seed/${encodeURIComponent(v.title)}/320/180`
    }))
  };
}

export async function chatWithNotes(notes: string, history: {role: string, text: string}[], message: string) {
  const response = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notes, history, message })
  });

  if (!response.ok) {
    throw new Error("Failed to chat via OpenRouter");
  }

  const data = await response.json();
  return data.text;
}
